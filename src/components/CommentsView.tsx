import React, { useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { COMMENT_TYPES, USER_ROLE_LABELS } from '../constants/standards';
import { createComment, deleteComment } from '../services/firestoreService';
import {
  CommentType,
  FeedbackComment,
  UserProfile,
  VendorStall,
} from '../types';

interface CommentsViewProps {
  profile: UserProfile;
  vendors: VendorStall[];
  comments: FeedbackComment[];
}

export function CommentsView({ profile, vendors, comments }: CommentsViewProps) {
  const defaultVendorId =
    profile.role === 'Vendor' && profile.assignedVendorId
      ? profile.assignedVendorId
      : vendors[0]?.id ?? '';

  const [selectedVendorId, setSelectedVendorId] = useState(defaultVendorId);
  const [filterVendorId, setFilterVendorId] = useState<string>('all');
  const [commentType, setCommentType] = useState<CommentType>(
    profile.role === 'Vendor' ? 'คำชี้แจงร้านค้า' : 'ข้อเสนอแนะ'
  );
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const vendor = vendors.find(
      (v) => v.id === (selectedVendorId || defaultVendorId || vendors[0]?.id)
    );
    if (!vendor || !content.trim()) return;

    setSubmitting(true);
    try {
      await createComment({
        vendor,
        evaluationId: '',
        authorUid: profile.uid,
        authorName: profile.displayName,
        authorRole: profile.role,
        commentType,
        content,
      });
      setContent('');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleComments = comments.filter((c) => {
    if (filterVendorId !== 'all' && c.vendorId !== filterVendorId) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          ความคิดเห็นและข้อเสนอแนะ
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          ช่องทางสื่อสารระหว่างผู้ประเมิน คณะกรรมการ ผู้ดูแลระบบ และผู้ประกอบการร้านค้า
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Compose Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            บันทึกความคิดเห็นใหม่
          </h2>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              ร้านค้าที่เกี่ยวข้อง
            </label>
            <select
              value={selectedVendorId || defaultVendorId || vendors[0]?.id || ''}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.stallNumber} — {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              ประเภทข้อความ
            </label>
            <select
              value={commentType}
              onChange={(e) => setCommentType(e.target.value as CommentType)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {COMMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              ข้อความ
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={1000}
              required
              placeholder="เขียนข้อเสนอแนะ คำชม หรือคำชี้แจง..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || vendors.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'กำลังส่ง...' : 'ส่งความคิดเห็น'}
          </button>
        </form>

        {/* Comments Stream */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              รายการความคิดเห็นทั้งหมด ({visibleComments.length})
            </span>
            <select
              value={filterVendorId}
              onChange={(e) => setFilterVendorId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <option value="all">ทุกร้านค้า</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.stallNumber} — {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {visibleComments.map((c) => {
              const typeColor =
                c.commentType === 'แจ้งแก้ไขเร่งด่วน'
                  ? 'text-rose-700 dark:text-rose-400'
                  : c.commentType === 'ชมเชย'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-700 dark:text-slate-300';

              const canDelete =
                profile.role === 'Admin' || c.authorUid === profile.uid;

              return (
                <div
                  key={c.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {c.authorName}
                      </span>{' '}
                      · {USER_ROLE_LABELS[c.authorRole]} · ร้าน{' '}
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        {c.vendorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-semibold ${typeColor}`}>
                        {c.commentType}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void deleteComment(c.id)}
                          aria-label="ลบความคิดเห็น"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {c.content}
                  </p>
                </div>
              );
            })}

            {visibleComments.length === 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  ยังไม่มีความคิดเห็นสำหรับตัวกรองที่เลือก
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
