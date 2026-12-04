import React, { useState, useEffect } from 'react';
import {
  Star,
  Send,
  Lock,
  ShieldCheck,
  CheckCircle2,
  MessageSquareHeart,
  LogIn,
  LogOut,
  Trash2,
  Check,
  X,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import {
  db,
  auth,
  googleProvider,
  ADMIN_EMAIL,
  OperationType,
  handleFirestoreError
} from '../firebase';

type FeedbackCategory = 'overall' | 'counseling' | 'games' | 'breathing' | 'ui';

interface SiteFeedbackItem {
  id: string;
  rating: number;
  comment: string;
  category: FeedbackCategory;
  nickname?: string;
  status: 'new' | 'reviewed';
  createdAt?: Timestamp | null;
}

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  overall: 'Tổng thể trang web',
  counseling: 'Tư vấn 3 mục & Chatbot',
  games: 'Trò chơi thư giãn',
  breathing: 'Thở thư giãn tam giác',
  ui: 'Giao diện & Màu sắc'
};

const RATING_TEXTS: Record<number, string> = {
  1: 'Cần cải thiện nhiều',
  2: 'Chưa thật sự hài lòng',
  3: 'Ổn và dễ dùng',
  4: 'Rất hữu ích & dễ chịu',
  5: 'Tuyệt vời & rất chữa lành'
};

/* ------------------ ERROR BOUNDARY FOR FIRESTORE OPERATIONS ------------------ */
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class FeedbackErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Đã có sự cố khi kết nối dữ liệu đánh giá.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <section id="feedback-section" className="py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          <div className="bg-white rounded-3xl p-6 border border-rose-200 shadow-sm text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <h4 className="text-base font-bold text-slate-800">
              Không thể tải mục Đánh giá & Góp ý lúc này
            </h4>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Vui lòng thử tải lại mục này hoặc kiểm tra quyền truy cập của tài khoản.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}

/* ------------------ MAIN FEEDBACK & ADMIN REVIEW COMPONENT ------------------ */
const FeedbackBoxInner: React.FC = () => {
  // User feedback form states
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackCategory>('overall');
  const [nickname, setNickname] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Admin modal & auth states
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Admin feedback list states
  const [feedbackList, setFeedbackList] = useState<SiteFeedbackItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'reviewed'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [fatalAsyncError, setFatalAsyncError] = useState<Error | null>(null);

  if (fatalAsyncError) {
    throw fatalAsyncError;
  }

  const isVerifiedAdmin = Boolean(
    currentUser &&
      currentUser.email?.toLowerCase() === ADMIN_EMAIL &&
      currentUser.emailVerified
  );

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // ONLY subscribe to /site_feedback when the Admin modal is open AND user is verified Admin
  useEffect(() => {
    if (!adminModalOpen || !authReady || !isVerifiedAdmin) {
      setFeedbackList([]);
      setLoadingList(false);
      return;
    }

    setLoadingList(true);
    const q = query(collection(db, 'site_feedback'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: SiteFeedbackItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            rating: Number(data.rating) || 5,
            comment: String(data.comment || ''),
            category: (data.category as FeedbackCategory) || 'overall',
            nickname: data.nickname ? String(data.nickname) : undefined,
            status: data.status === 'reviewed' ? 'reviewed' : 'new',
            createdAt: (data.createdAt as Timestamp) ?? null
          };
        });
        setFeedbackList(items);
        setLoadingList(false);
      },
      (error) => {
        setLoadingList(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'site_feedback');
        } catch (wrappedErr) {
          setFatalAsyncError(wrappedErr as Error);
        }
      }
    );

    return () => unsubscribe();
  }, [adminModalOpen, authReady, isVerifiedAdmin]);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedComment = comment.trim();
    const trimmedNickname = nickname.trim().slice(0, 60);

    if (rating < 1 || rating > 5) {
      setFormError('Vui lòng chọn mức đánh giá từ 1 đến 5 sao.');
      return;
    }
    if (!trimmedComment) {
      setFormError('Vui lòng chia sẻ một vài dòng góp ý để trang web hoàn thiện hơn nhé.');
      return;
    }
    if (trimmedComment.length > 1000) {
      setFormError('Nội dung góp ý tối đa 1000 ký tự.');
      return;
    }

    setSubmitting(true);
    const docId = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const docPath = `site_feedback/${docId}`;

    try {
      const payload: Record<string, any> = {
        rating,
        comment: trimmedComment,
        category,
        status: 'new',
        createdAt: serverTimestamp()
      };
      if (trimmedNickname.length > 0) {
        payload.nickname = trimmedNickname;
      }

      await setDoc(doc(db, 'site_feedback', docId), payload);
      setSubmitSuccess(true);
      setComment('');
      setNickname('');
      setRating(5);
      setCategory('overall');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      } catch (wrappedErr) {
        const msg = error instanceof Error ? error.message : '';
        if (msg.toLowerCase().includes('permission')) {
          setFatalAsyncError(wrappedErr as Error);
        } else {
          setFormError('Không thể gửi góp ý lúc này. Bạn vui lòng thử lại sau ít phút nhé.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError('Đăng nhập Google không thành công. Vui lòng thử lại.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminSignOut = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const handleMarkReviewed = async (item: SiteFeedbackItem) => {
    if (!isVerifiedAdmin || item.status === 'reviewed') return;
    const docPath = `site_feedback/${item.id}`;
    try {
      await updateDoc(doc(db, 'site_feedback', item.id), {
        status: 'reviewed'
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      } catch (wrappedErr) {
        setFatalAsyncError(wrappedErr as Error);
      }
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!isVerifiedAdmin) return;
    const docPath = `site_feedback/${id}`;
    try {
      await deleteDoc(doc(db, 'site_feedback', id));
      setConfirmDeleteId(null);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      } catch (wrappedErr) {
        setFatalAsyncError(wrappedErr as Error);
      }
    }
  };

  const activeRating = hoverRating ?? rating;
  const totalCount = feedbackList.length;
  const unreadCount = feedbackList.filter((f) => f.status === 'new').length;
  const avgRating =
    totalCount > 0
      ? (feedbackList.reduce((sum, f) => sum + f.rating, 0) / totalCount).toFixed(1)
      : '0.0';

  const visibleFeedback = feedbackList.filter((f) =>
    statusFilter === 'all' ? true : f.status === statusFilter
  );

  return (
    <section id="feedback-section" className="py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="bg-white/95 rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-sm space-y-6">
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sky-50">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 mb-1">
              <MessageSquareHeart className="w-4 h-4 text-rose-500" />
              <span>Đánh giá & Góp ý cải thiện trang web</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Bạn Cảm Thấy Trang Web Thế Nào?
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-xl">
              Mọi góp ý của bạn giúp Tâm An Học Đường ngày càng hoàn thiện và thân thiện hơn. Các đánh giá được bảo mật riêng tư.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200 hover:border-sky-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Quản trị viên xem đánh giá</span>
          </button>
        </div>

        {/* User Feedback Submission Form */}
        {submitSuccess ? (
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-6 sm:p-8 text-center space-y-3 animate-fadeIn">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-800">
              Cảm ơn bạn đã gửi đánh giá góp ý!
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Góp ý của bạn đã được ghi nhận an toàn. Chỉ quản trị viên mới có quyền xem nội dung này để nâng cấp trải nghiệm cho bạn và các bạn học sinh khác.
            </p>
            <button
              type="button"
              onClick={() => setSubmitSuccess(false)}
              className="mt-2 px-5 py-2 rounded-xl bg-white hover:bg-emerald-100/60 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Gửi thêm góp ý khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitFeedback} className="space-y-5">
            {/* Interactive Star Rating */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-sky-50/50 border border-sky-100 rounded-2xl p-4">
              <div>
                <span className="block text-xs font-bold text-slate-700">
                  Mức độ hài lòng của bạn:
                </span>
                <span className="text-xs text-sky-700 font-semibold">
                  {RATING_TEXTS[activeRating]} ({activeRating}/5 sao)
                </span>
              </div>

              <div
                className="flex items-center gap-1.5"
                onMouseLeave={() => setHoverRating(null)}
                role="radiogroup"
                aria-label="Chọn số sao đánh giá"
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const filled = starValue <= activeRating;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      className="p-1.5 rounded-xl hover:bg-amber-50 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                      aria-label={`${starValue} sao`}
                      aria-checked={rating === starValue}
                      role="radio"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          filled
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 fill-slate-100'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category & Optional Nickname */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Mục bạn muốn góp ý:
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-sky-50/40 border border-sky-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                >
                  {(Object.keys(CATEGORY_LABELS) as FeedbackCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tên hoặc bút danh (không bắt buộc):
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="VD: Bạn học sinh lớp 10 (hoặc để trống)"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-sky-50/40 border border-sky-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                />
              </div>
            </div>

            {/* Comment Box */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Nội dung góp ý của bạn:
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {comment.length}/1000
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chia sẻ điều bạn thích, điểm cần chỉnh sửa hoặc tính năng bạn mong muốn có thêm..."
                className="w-full p-3.5 rounded-2xl bg-sky-50/30 border border-sky-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white resize-y"
              />
            </div>

            {formError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Đánh giá được bảo mật — chỉ Quản trị viên mới xem được.</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang gửi góp ý...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Gửi đánh giá góp ý</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ADMIN-ONLY FEEDBACK VIEWER MODAL */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Quản trị viên xem đánh giá trang web"
        >
          <div className="bg-white rounded-3xl border border-sky-100 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden animate-fadeIn">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-sky-100 flex items-center justify-between gap-4 bg-sky-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-800">
                    Khu Vực Quản Trị Viên — Xem Đánh Giá
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Chỉ tài khoản Quản trị viên được ủy quyền mới có thể xem danh sách góp ý.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-500 transition-colors cursor-pointer"
                aria-label="Đóng cửa sổ quản trị"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {!authReady ? (
                <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-sky-600" />
                  <span>Đang kiểm tra phiên đăng nhập...</span>
                </div>
              ) : !currentUser ? (
                /* State 1: Not Signed In */
                <div className="py-8 text-center space-y-4 max-w-md mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h4 className="text-lg font-extrabold text-slate-800">
                    Đăng nhập Quản trị viên
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Để bảo vệ quyền riêng tư của người góp ý, vui lòng đăng nhập bằng tài khoản Google Quản trị viên để xem toàn bộ đánh giá trang web.
                  </p>

                  {authError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                      {authError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleAdminGoogleSignIn}
                    disabled={isLoggingIn}
                    className="px-6 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>
                      {isLoggingIn ? 'Đang mở đăng nhập...' : 'Đăng nhập bằng Google'}
                    </span>
                  </button>
                </div>
              ) : !isVerifiedAdmin ? (
                /* State 2: Signed In, Not Admin */
                <div className="py-8 text-center space-y-4 max-w-md mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                  <h4 className="text-lg font-extrabold text-slate-800">
                    Không có quyền Quản trị viên
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Tài khoản <strong>{currentUser.email}</strong> không phải Quản trị viên được cấp quyền xem các đánh giá riêng tư.
                  </p>
                  <button
                    type="button"
                    onClick={handleAdminSignOut}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất để đổi tài khoản</span>
                  </button>
                </div>
              ) : (
                /* State 3: Verified Admin Dashboard */
                <div className="space-y-5">
                  {/* Admin Session & Stats Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-50/70 border border-sky-100 rounded-2xl p-4">
                    <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-700 tabular-nums">
                      <div>
                        <span className="text-slate-500 block text-[11px]">Tổng đánh giá</span>
                        <span className="text-lg font-extrabold text-slate-800">{totalCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[11px]">Trung bình sao</span>
                        <span className="text-lg font-extrabold text-amber-600">
                          {avgRating} / 5
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[11px]">Chưa xem</span>
                        <span className="text-lg font-extrabold text-sky-700">{unreadCount}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 hidden sm:inline">
                        {currentUser.email}
                      </span>
                      <button
                        type="button"
                        onClick={handleAdminSignOut}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter Segmented Controls */}
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { id: 'all', label: `Tất cả (${totalCount})` },
                        { id: 'new', label: `Chưa xem (${unreadCount})` },
                        { id: 'reviewed', label: `Đã xem (${totalCount - unreadCount})` }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                          statusFilter === tab.id
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Feedback Cards List */}
                  {loadingList ? (
                    <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-sky-600" />
                      <span>Đang tải danh sách đánh giá...</span>
                    </div>
                  ) : visibleFeedback.length === 0 ? (
                    <div className="py-10 text-center rounded-2xl border border-dashed border-sky-200 bg-sky-50/30 text-xs text-slate-500">
                      Chưa có đánh giá góp ý nào trong mục này.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {visibleFeedback.map((item) => {
                        const dateStr = item.createdAt
                          ? item.createdAt.toDate().toLocaleString('vi-VN')
                          : 'Vừa gửi';

                        return (
                          <div
                            key={item.id}
                            className={`p-4 rounded-2xl border transition-colors ${
                              item.status === 'new'
                                ? 'bg-sky-50/45 border-sky-200'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-0.5" aria-label={`${item.rating} sao`}>
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-3.5 h-3.5 ${
                                        s <= item.rating
                                          ? 'text-amber-400 fill-amber-400'
                                          : 'text-slate-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-xs font-bold text-slate-700">
                                  {CATEGORY_LABELS[item.category]}
                                </span>
                                <span className="text-xs text-slate-400">·</span>
                                <span className="text-xs font-medium text-slate-600">
                                  {item.nickname || 'Người dùng ẩn danh'}
                                </span>
                              </div>

                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {dateStr}
                              </span>
                            </div>

                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                              {item.comment}
                            </p>

                            <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-[11px] font-bold ${
                                  item.status === 'new' ? 'text-sky-700' : 'text-emerald-700'
                                }`}
                              >
                                {item.status === 'new' ? 'Mới nhận' : 'Đã xem'}
                              </span>

                              <div className="flex items-center gap-2">
                                {item.status === 'new' && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkReviewed(item)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Đánh dấu đã xem</span>
                                  </button>
                                )}

                                {confirmDeleteId === item.id ? (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFeedback(item.id)}
                                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Xác nhận xóa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Hủy
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Xóa</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const FeedbackBox: React.FC = () => (
  <FeedbackErrorBoundary>
    <FeedbackBoxInner />
  </FeedbackErrorBoundary>
);
