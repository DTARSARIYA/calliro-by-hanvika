import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';

const RATING_LABELS: Record<number, string> = {
  1: '1 — Poor',
  2: '2 — Fair',
  3: '3 — Good',
  4: '4 — Very Good',
  5: '5 — Excellent',
};

interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  productId: number;
  productName: string;
  initialName?: string;
  onSubmitted?: () => void;
}

interface FieldErrors {
  rating?: string;
  name?: string;
  body?: string;
}

export function ReviewModal({
  open,
  onClose,
  productId,
  productName,
  initialName = '',
  onSubmitted,
}: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [name, setName] = useState(initialName);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Sync initial customer name when modal opens
  useEffect(() => {
    if (open) {
      setName((prev) => prev || initialName);
      setErrors({});
      setApiError(null);
      setSubmitted(false);
      setHoverRating(null);
    }
  }, [open, initialName]);

  // Lock body scroll & handle Escape key while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const displayedRating = hoverRating ?? rating;

  function handleStarKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>, current: number) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(5, current + 1);
      setRating(next);
      setErrors((prev) => ({ ...prev, rating: undefined }));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(1, current - 1);
      setRating(next);
      setErrors((prev) => ({ ...prev, rating: undefined }));
    }
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      next.rating = 'Please choose a star rating from 1 to 5.';
    }
    if (name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (body.trim().length < 10) {
      next.body = 'Please share at least 10 characters in your review.';
    }
    return next;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setApiError(null);

    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await apiFetch('/cms/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId,
          customerName: name.trim(),
          rating,
          title: title.trim(),
          body: body.trim(),
        }),
      });
      setSubmitted(true);
      setTitle('');
      setBody('');
      onSubmitted?.();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to submit your review right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#DBE2E6] bg-white p-6 shadow-2xl sm:p-7"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DBE2E6] pb-4">
          <div className="min-w-0">
            <h3
              id="review-modal-title"
              className="font-display text-2xl font-normal leading-tight text-[#002235]"
            >
              Write a Review
            </h3>
            <p className="mt-1 truncate font-sans text-xs text-[#527283]">{productName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review dialog"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#527283] transition-colors hover:bg-[#FFFFFF] hover:text-[#002235]"
          >
            <X className="h-5 w-5 stroke-[1.5]" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-11 w-11 text-[#003049]" />
            <h4 className="mt-4 font-display text-2xl font-normal text-[#002235]">
              Thank you for your review
            </h4>
            <p className="mx-auto mt-2 max-w-sm font-sans text-xs leading-relaxed text-[#527283]">
              Your review has been received and is pending moderation. Once approved by the Calliro team, it will appear on this product page.
            </p>
            <Button type="button" variant="primary" size="md" className="mt-6" onClick={onClose}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5 font-sans">
            {/* Rating Picker */}
            <div>
              <span className="mb-2 block text-xs font-medium text-[#002235]">
                Your Rating <span className="text-[#8C2F39]">*</span>
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="radiogroup"
                  aria-label="Star rating"
                  className="flex items-center gap-1"
                  onMouseLeave={() => setHoverRating(null)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= displayedRating;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`Rate ${star} out of 5 stars`}
                        onMouseEnter={() => setHoverRating(star)}
                        onClick={() => {
                          setRating(star);
                          setErrors((prev) => ({ ...prev, rating: undefined }));
                        }}
                        onKeyDown={(e) => handleStarKeyDown(e, star)}
                        className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]"
                      >
                        <Star
                          className={`h-6 w-6 stroke-[1.5] transition-colors ${
                            active ? 'fill-[#003049] text-[#003049]' : 'text-[#003049]/25'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-medium text-[#003049]">
                  {RATING_LABELS[displayedRating] || ''}
                </span>
              </div>
              {errors.rating && (
                <p className="mt-1.5 text-[11px] text-[#8C2F39]">{errors.rating}</p>
              )}
            </div>

            {/* Name Field */}
            <div>
              <label
                htmlFor="review-customer-name"
                className="mb-1.5 block text-xs font-medium text-[#002235]"
              >
                Your Name <span className="text-[#8C2F39]">*</span>
              </label>
              <input
                id="review-customer-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Enter your name"
                aria-invalid={Boolean(errors.name)}
                className={`w-full rounded-[6px] border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#002235] transition-colors focus:bg-white focus:outline-none ${
                  errors.name
                    ? 'border-[#8C2F39] focus:border-[#8C2F39]'
                    : 'border-[#DBE2E6] focus:border-[#003049]'
                }`}
              />
              {errors.name && (
                <p className="mt-1.5 text-[11px] text-[#8C2F39]">{errors.name}</p>
              )}
            </div>

            {/* Headline Field */}
            <div>
              <label
                htmlFor="review-headline"
                className="mb-1.5 block text-xs font-medium text-[#002235]"
              >
                Review Headline{' '}
                <span className="font-normal text-[#527283]">(optional)</span>
              </label>
              <input
                id="review-headline"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Stunning everyday sparkle"
                className="w-full rounded-[6px] border border-[#DBE2E6] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#002235] transition-colors focus:border-[#003049] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Review Body */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="review-body"
                  className="text-xs font-medium text-[#002235]"
                >
                  Your Review <span className="text-[#8C2F39]">*</span>
                </label>
                <span className="tabular-nums text-[10.5px] text-[#527283]">
                  {body.length} / 1200
                </span>
              </div>
              <textarea
                id="review-body"
                rows={4}
                maxLength={1200}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (errors.body) setErrors((prev) => ({ ...prev, body: undefined }));
                }}
                placeholder="Share your thoughts on craftsmanship, sparkle, and fit"
                aria-invalid={Boolean(errors.body)}
                className={`w-full resize-none rounded-[6px] border bg-[#FFFFFF] px-3.5 py-2.5 text-sm leading-relaxed text-[#002235] transition-colors focus:bg-white focus:outline-none ${
                  errors.body
                    ? 'border-[#8C2F39] focus:border-[#8C2F39]'
                    : 'border-[#DBE2E6] focus:border-[#003049]'
                }`}
              />
              {errors.body && (
                <p className="mt-1.5 text-[11px] text-[#8C2F39]">{errors.body}</p>
              )}
            </div>

            {apiError && (
              <p
                role="alert"
                className="rounded-[6px] border border-[#8C2F39]/35 bg-[#FAEEEE] px-3.5 py-2.5 text-xs text-[#8C2F39]"
              >
                {apiError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="md" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="md" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Review'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
