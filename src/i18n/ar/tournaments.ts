/** Tournaments list and tournament details (bracket, cancel, force advance). */
export const tournaments: Record<string, string> = {
  // List
  "Browse tournaments, monitor registrations, and manage tournament details.":
    "تصفّح البطولات، وتابع التسجيل، وأدِر تفاصيل كل بطولة.",
  "Starts At": "موعد البدء",
  "Minimum: {count}": "الحد الأدنى: {count}",
  "On This Page": "في هذه الصفحة",
  "Filter by tournament status": "تصفية حسب حالة البطولة",
  "Filter by Damascus date": "التصفية حسب التاريخ (توقيت دمشق)",
  "No tournaments found for these filters.": "لا توجد بطولات بهذه الفلاتر.",
  "{count} tournaments on this page": "{count} بطولة في هذه الصفحة",

  // Status labels (readable English forms of the enum values)
  Scheduled: "مجدولة",
  "Registration Open": "التسجيل مفتوح",
  "Registration Closed": "التسجيل مغلق",
  "In Progress": "جارية",
  Finished: "منتهية",
  Cancelled: "ملغاة",

  // Pairing statuses
  Pending: "بالانتظار",
  Ready: "جاهزة",
  Done: "انتهت",

  // How a pairing was decided
  "Last Deal": "الجولة الأخيرة",
  "Trix Finish": "إنهاء التركس",
  "Coin Flip": "القرعة",
  "No Show": "لم يحضر",
  Walkover: "تأهل مباشر",
  "Computer Auto": "تلقائي (ضد الكمبيوتر)",
  Abandoned: "ترك المباراة",
  "Admin Decision": "قرار المشرف",

  // Details
  "Back to Tournaments": "العودة إلى البطولات",
  "Unable to load tournament": "تعذّر تحميل البطولة",
  "Tournament data was not returned by the API.": "لم يُرجع الخادم بيانات البطولة.",
  "An unexpected error occurred.": "حدث خطأ غير متوقع.",
  "Unknown Player": "لاعب غير معروف",
  "Tournament Details": "تفاصيل البطولة",
  "Cancel Tournament": "إلغاء البطولة",
  "Refresh warning": "تعذّر التحديث",
  "Registered Players": "اللاعبون المسجّلون",
  "/ {count} minimum": "/ الحد الأدنى {count}",
  Rounds: "الجولات",
  "Tournament Status": "حالة البطولة",
  "Tournament Information": "معلومات البطولة",
  "Tournament ID": "معرّف البطولة",
  "Slot ID": "معرّف الموعد",
  "Registration Opens": "فتح التسجيل",
  "Registration Closes": "إغلاق التسجيل",
  "Expected End": "النهاية المتوقعة",
  "Started At": "بدأت في",
  "Finished At": "انتهت في",
  "Cancelled At": "أُلغيت في",
  "Winner ID": "معرّف الفائز",
  "Cancellation Reason": "سبب الإلغاء",

  // Bracket
  "Tournament Bracket ({count} pairings)": "شجرة البطولة ({count} مواجهة)",
  "No bracket pairings available for this tournament.": "لا توجد مواجهات في شجرة هذه البطولة.",
  "Round {n}": "الجولة {n}",
  "Pairing {n}": "المواجهة {n}",
  Rating: "التصنيف",
  "Winner decided": "تم تحديد الفائز",
  "Decided by:": "طريقة الحسم:",
  "Starts: {time}": "يبدأ: {time}",
  "Open match": "فتح المباراة",
  "Force Advance": "تأهيل إجباري",

  // Administration
  "Tournament Administration": "إدارة البطولة",
  "Administrative actions are recorded in the audit log. Use them only when necessary.":
    "تُسجَّل الإجراءات الإدارية في سجل التدقيق. لا تستخدمها إلا عند الضرورة.",
  "Reload Details": "إعادة تحميل التفاصيل",
  "Cancellation is unavailable for tournaments in this state.": "لا يمكن إلغاء بطولة في هذه الحالة.",

  // Cancel dialog
  "Confirm Cancellation": "تأكيد الإلغاء",
  "This action cannot be undone.": "لا يمكن التراجع عن هذا الإجراء.",
  "Registered players will be notified. Existing ratings for already-decided matches will remain unchanged.":
    "سيُبلَّغ اللاعبون المسجّلون. تبقى تصنيفات المباريات المحسومة سابقاً كما هي.",
  "Reason (optional, maximum 200 characters)": "السبب (اختياري، 200 حرف كحد أقصى)",
  "Enter the cancellation reason...": "اكتب سبب الإلغاء...",
  "Cancellation reason cannot exceed 200 characters.": "لا يمكن أن يتجاوز سبب الإلغاء 200 حرف.",
  "Tournament cancelled successfully.": "تم إلغاء البطولة.",

  // Force advance dialog
  "Force Advance Pairing": "تأهيل إجباري في المواجهة",
  "Confirm Decision": "تأكيد القرار",
  "Emergency administrative action": "إجراء إداري طارئ",
  "This can cancel a match currently being played and advance the bracket. The pairing decision itself does not adjust player ratings.":
    "قد يُلغي هذا مباراة جارية ويُكمل شجرة البطولة. قرار المواجهة نفسه لا يغيّر تصنيف اللاعبين.",
  Pairing: "المواجهة",
  "{a} vs {b}": "{a} ضد {b}",
  Winner: "الفائز",
  "No winner (null)": "بلا فائز",
  "Reason (required)": "السبب (إلزامي)",
  "Explain why this pairing must be decided manually...": "اشرح لماذا يجب حسم هذه المواجهة يدوياً...",
  "Please provide a reason of at least 3 characters.": "اكتب سبباً من 3 أحرف على الأقل.",
  "Reason cannot exceed 200 characters.": "لا يمكن أن يتجاوز السبب 200 حرف.",
  "Pairing decided successfully.": "تم حسم المواجهة.",
};
