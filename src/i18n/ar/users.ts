/** Users list, user details drawer, ban / unban, rating history and adjustment. */
export const users: Record<string, string> = {
  // Page header and filters
  "Users Management": "إدارة المستخدمين",
  "Search, filter and manage platform accounts.": "ابحث في حسابات المنصة وصفِّها وأدِرها.",
  "Search username, email, phone or ID": "ابحث باسم المستخدم أو البريد أو الهاتف أو المعرّف",
  "All roles": "كل الأدوار",
  Admin: "مشرف",
  "Super Admin": "مشرف عام",
  Active: "نشط",
  Banned: "محظور",
  "All accounts": "كل الحسابات",
  "Live accounts": "الحسابات القائمة",
  "Deleted accounts": "الحسابات المحذوفة",
  Retry: "إعادة المحاولة",
  "No users found": "لا يوجد مستخدمون",
  "Failed to load users.": "تعذّر تحميل المستخدمين.",

  // Table
  User: "المستخدم",
  "Email / Phone": "البريد / الهاتف",
  Role: "الدور",
  Ban: "حظر",
  Unban: "إلغاء الحظر",

  // User statuses
  ACTIVE: "نشط",
  BANNED: "محظور",

  // Details drawer
  "User Details": "تفاصيل المستخدم",
  "View matches": "عرض المباريات",
  "Failed to load user details.": "تعذّر تحميل تفاصيل المستخدم.",
  Email: "البريد الإلكتروني",
  Phone: "الهاتف",
  Arabic: "العربية",
  English: "الإنكليزية",
  "Profile complete": "الملف الشخصي مكتمل",
  "Last seen": "آخر ظهور",
  "Ban reason": "سبب الحظر",
  "Deleted at": "تاريخ الحذف",
  Social: "العلاقات",
  Friends: "الأصدقاء",
  "Blocks given": "الحظر الصادر",
  "Blocks received": "الحظر الوارد",
  "Recent sessions": "الجلسات الأخيرة",
  "Device: {id}": "الجهاز: {id}",
  "Last used: {date}": "آخر استخدام: {date}",
  Revoked: "ملغاة",
  "Not revoked": "سارية",
  "No sessions found.": "لا توجد جلسات.",

  // Ban / unban
  "Ban user": "حظر المستخدم",
  "Ban @{username}? This will sign the account out everywhere.":
    "حظر @{username}؟ سيتم تسجيل خروج الحساب من كل الأجهزة.",
  "Reason for the ban (optional)": "سبب الحظر (اختياري)",
  "User banned successfully.": "تم حظر المستخدم بنجاح.",
  "Failed to ban user.": "تعذّر حظر المستخدم.",
  "Unban this user?": "إلغاء حظر هذا المستخدم؟",
  "The account @{username} will be allowed to sign in again.":
    "سيُسمح للحساب @{username} بتسجيل الدخول مجدداً.",
  "User unbanned successfully": "تم إلغاء حظر المستخدم بنجاح",
  "Failed to unban user": "تعذّر إلغاء حظر المستخدم",

  // Rating history
  "Rating History": "سجل التصنيف",
  "Adjust Rating": "تعديل التصنيف",
  "Failed to load rating history.": "تعذّر تحميل سجل التصنيف.",
  Change: "التغيير",
  Before: "قبل",
  After: "بعد",
  Note: "ملاحظة",
  "Load more rating history": "تحميل المزيد من سجل التصنيف",

  // Rating change reasons
  MATCH_WIN: "فوز بمباراة",
  MATCH_LOSS: "خسارة مباراة",
  WITHDRAW: "انسحاب",
  TOURNAMENT_BONUS: "مكافأة بطولة",
  ADMIN_ADJUST: "تعديل إداري",

  // Rating adjustment
  "Adjust Rating — @{username}": "تعديل التصنيف — @{username}",
  "Apply Adjustment": "تطبيق التعديل",
  "Positive values add points; negative values subtract points.":
    "القيم الموجبة تضيف نقاطاً، والقيم السالبة تخصم نقاطاً.",
  "The adjustment is recorded in the rating ledger and audit log.":
    "يُسجَّل التعديل في سجل التصنيف وسجل التدقيق.",
  "Points adjustment": "تعديل النقاط",
  "Example: 100 or -50": "مثال: 100 أو \u200e-50",
  "Explain why this adjustment is needed": "اشرح سبب الحاجة إلى هذا التعديل",
  "Enter a non-zero whole number between -10000 and 10000.":
    "أدخل عدداً صحيحاً غير الصفر بين \u200e-10000 و 10000.",
  "Reason must be between 3 and 200 characters.": "يجب أن يكون السبب بين 3 و200 حرف.",
  "Player rating adjusted successfully.": "تم تعديل تصنيف اللاعب بنجاح.",
  "Failed to adjust player rating.": "تعذّر تعديل تصنيف اللاعب.",
  "Rating Adjustment Result": "نتيجة تعديل التصنيف",
  "Points adjusted": "النقاط المعدّلة",
  "Rating before": "التصنيف قبل التعديل",
  "Rating after": "التصنيف بعد التعديل",
  Tier: "الفئة",
  "Tier minimum": "الحد الأدنى للفئة",
  "Tier suit": "نوع الفئة",
};
