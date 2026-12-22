import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { StarRating } from '../ui/StarRating';
import {
  deleteReviewDoc,
  updateEnquiryDoc,
  updateFeedbackDoc,
  updateReviewModeration,
} from '../../services/firestoreService';
import type {
  EnquiryRecord,
  FeedbackRecord,
  ReviewRecord,
  ReviewStatus,
  StaffRole,
} from '../../types';

interface ReviewsManagerProps {
  mode: 'reviews' | 'enquiries';
  role: StaffRole;
  reviews: ReviewRecord[];
  feedback: FeedbackRecord[];
  enquiries: EnquiryRecord[];
  firebaseAuthorized: boolean;
  t: (key: string) => string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function ReviewsManager({
  mode,
  role,
  reviews,
  feedback,
  enquiries,
  firebaseAuthorized,
  t,
  onRefresh,
  onNotify,
}: ReviewsManagerProps) {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const ensureAuth = () => {
    if (!firebaseAuthorized) {
      onNotify('error', 'Connect your authorized Firebase account first.');
      return false;
    }
    return true;
  };

  const moderateReview = async (rev: ReviewRecord, status: ReviewStatus) => {
    if (!ensureAuth()) return;
    try {
      await updateReviewModeration(rev.id, status, replyDrafts[rev.id] ?? rev.ownerReply, role);
      await onRefresh();
      onNotify('success', `Review marked ${status}.`);
    } catch {
      onNotify('error', 'Could not update review.');
    }
  };

  const removeReview = async (id: string) => {
    if (!ensureAuth()) return;
    try {
      await deleteReviewDoc(id, role);
      await onRefresh();
      onNotify('success', 'Review deleted.');
    } catch {
      onNotify('error', 'Could not delete review.');
    }
  };

  if (mode === 'enquiries') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabEnquiries')}</h2>
        {enquiries.length === 0 ? (
          <div className="bg-white border border-[#e4d6be] rounded-xl p-8 text-center text-sm text-[#5c4838]">
            No contact enquiries yet.
          </div>
        ) : (
          <div className="space-y-4">
            {enquiries.map((enq) => (
              <div key={enq.id} className="bg-white border border-[#e4d6be] rounded-xl p-5 flex flex-wrap justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#231810]">{enq.name}</p>
                  <p className="text-xs font-mono text-[#7c6653]">
                    +91 {enq.phone} {enq.email ? `· ${enq.email}` : ''}
                  </p>
                  <p className="text-sm text-[#3c2a1c] mt-2">{enq.message}</p>
                </div>
                <select
                  value={enq.status}
                  onChange={async (e) => {
                    if (!ensureAuth()) return;
                    await updateEnquiryDoc(enq.id, e.target.value as EnquiryRecord['status'], role);
                    await onRefresh();
                    onNotify('success', 'Enquiry status updated.');
                  }}
                  aria-label={`Status for enquiry from ${enq.name}`}
                  className="h-9 text-xs border border-[#dcc9aa] rounded-lg px-2.5 bg-[#fcf9f2]"
                >
                  <option value="new">New</option>
                  <option value="responded">Responded</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('navReviews')}</h2>
        {reviews.length === 0 ? (
          <div className="bg-white border border-[#e4d6be] rounded-xl p-8 text-center text-sm text-[#5c4838]">
            No customer reviews submitted yet.
          </div>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} className="bg-white border border-[#e4d6be] rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-[#231810]">{rev.customerName}</p>
                  <p className="text-xs text-[#7c6653]">
                    {rev.productName} · <span className="uppercase font-semibold">{rev.status}</span>
                  </p>
                </div>
                <StarRating value={rev.rating} size="sm" />
              </div>
              <p className="text-sm text-[#3c2a1c]">{rev.comment}</p>
              <input
                type="text"
                placeholder="Write owner reply..."
                value={replyDrafts[rev.id] ?? rev.ownerReply}
                onChange={(e) => setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => moderateReview(rev, 'approved')}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#245c36] text-white rounded-lg cursor-pointer"
                >
                  {t('approveBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => moderateReview(rev, 'rejected')}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#c98a1a] text-[#8a5d0c] rounded-lg cursor-pointer"
                >
                  {t('rejectBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => moderateReview(rev, 'hidden')}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#dcc9aa] text-[#5c4838] rounded-lg cursor-pointer"
                >
                  {t('hideBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => removeReview(rev.id)}
                  aria-label={`Delete review by ${rev.customerName}`}
                  className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#8e1c1c] border border-[#8e1c1c]/30 rounded-lg cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('deleteBtn')}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('navFeedback')}</h2>
        {feedback.length === 0 ? (
          <div className="bg-white border border-[#e4d6be] rounded-xl p-8 text-center text-sm text-[#5c4838]">
            No website feedback submitted yet.
          </div>
        ) : (
          feedback.map((fb) => (
            <div key={fb.id} className="bg-white border border-[#e4d6be] rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-[#231810]">{fb.customerName}</p>
                  <p className="text-xs text-[#7c6653]">
                    {fb.category} · <span className="uppercase font-semibold">{fb.status}</span>
                  </p>
                </div>
                <StarRating value={fb.rating} size="sm" />
              </div>
              <p className="text-sm text-[#3c2a1c]">{fb.message}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Optional reply..."
                  value={replyDrafts[fb.id] ?? fb.ownerReply}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [fb.id]: e.target.value })}
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!ensureAuth()) return;
                    await updateFeedbackDoc(fb.id, 'resolved', replyDrafts[fb.id] ?? fb.ownerReply, role);
                    await onRefresh();
                    onNotify('success', 'Feedback marked resolved.');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#245c36] text-white rounded-lg cursor-pointer"
                >
                  Mark Resolved
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
