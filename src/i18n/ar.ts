/** English|Arabic, one per line. `npm run check:i18n` reports anything missing. */
const TEXT = `
Cash on hand|النقد في الصندوق
Bank account|الحساب البنكي
Cheques under collection|شيكات تحت التحصيل
Accounts receivable|الذمم المدينة
Input VAT recoverable|ضريبة المدخلات القابلة للاسترداد
Employee advances|سلف الموظفين
Output VAT payable|ضريبة المخرجات المستحقة
Security deposits held|مبالغ التأمين المحتجزة
Office rent income|إيراد إيجار المكاتب
Dedicated desk income|إيراد المكاتب المخصصة
Flexi desk income|إيراد المكاتب المرنة
Ejari desk income|إيراد مكاتب إيجاري
Meeting room income|إيراد قاعات الاجتماعات
Other income|إيرادات أخرى
Building rent|إيجار المبنى
Utilities|المرافق
Salaries|الرواتب
Maintenance|الصيانة
Marketing|التسويق
Other expenses|مصروفات أخرى
Passport|جواز السفر
Visa|التأشيرة
Emirates ID|الهوية الإماراتية
Labour card|بطاقة العمل
Ejari contract expired|انتهى عقد إيجاري
Contract expired|انتهى العقد
Ejari contract ending soon|عقد إيجاري ينتهي قريباً
Contract ending soon|عقد ينتهي قريباً
Cheque due for deposit|شيك مستحق الإيداع
Bounced cheque|شيك مرتجع
Payment overdue|دفعة متأخرة
Payment due soon|دفعة مستحقة قريباً
Trade license expired|انتهت الرخصة التجارية
Trade license expiring|الرخصة التجارية تنتهي قريباً
Employee document expired|انتهت وثيقة موظف
Employee document expiring|وثيقة موظف تنتهي قريباً
Owner's capital|رأس مال المالك
This record no longer exists. Refresh the page.|هذا السجل لم يعد موجوداً. حدّث الصفحة.
The ledger entry does not balance.|القيد المحاسبي غير متوازن.
Enter a unit code.|أدخل رمز الوحدة.
Another unit already uses the code {code}.|توجد وحدة أخرى بالرمز {code}.
Amounts cannot be negative.|لا يمكن أن تكون المبالغ سالبة.
Capacity must be at least 1.|يجب أن تكون السعة 1 على الأقل.
This unit has contracts, so its type cannot change.|لهذه الوحدة عقود، لذلك لا يمكن تغيير نوعها.
Unit {code} updated|تم تحديث الوحدة {code}
Unit {code} added|تمت إضافة الوحدة {code}
Unit {code} is held by contract {number}. Terminate the contract first.|الوحدة {code} مشغولة بالعقد {number}. أنهِ العقد أولاً.
Unit {code} archived|تمت أرشفة الوحدة {code}
Unit {code} restored|تمت استعادة الوحدة {code}
Enter a whole number between 0 and 2000.|أدخل رقماً صحيحاً بين 0 و2000.
Cannot reduce to {total} desks. {held} desks are held by contracts, and occupied desks are never removed. The lowest total you can set now is {held}. Terminate contracts first to go lower.|لا يمكن التخفيض إلى {total} مكتب. يوجد {held} مكتب مرتبط بعقود، ولا تُحذف المكاتب المشغولة أبداً. أقل عدد ممكن الآن هو {held}. أنهِ بعض العقود أولاً للتخفيض أكثر.
Ejari desks set to {total}|تم ضبط عدد مكاتب إيجاري على {total}
Enter a prefix of 1 to 8 characters that does not end in a number, for example EJ-.|أدخل بادئة من 1 إلى 8 أحرف لا تنتهي برقم، مثل EJ-.
Other units already use this prefix.|توجد وحدات أخرى تستخدم هذه البادئة.
Ejari prefix set to {prefix}|تم ضبط بادئة مكاتب إيجاري على {prefix}
Enter the company name.|أدخل اسم الشركة.
Enter the contact person.|أدخل اسم الشخص المسؤول.
Enter a valid phone number, for example +971 50 123 4567.|أدخل رقم هاتف صحيحاً، مثل ‎+971 50 123 4567.
Enter a valid email address.|أدخل بريداً إلكترونياً صحيحاً.
A TRN has 15 digits.|الرقم الضريبي مكوّن من 15 رقماً.
Enter a valid date.|أدخل تاريخاً صحيحاً.
A client with this name already exists.|يوجد عميل بهذا الاسم.
Client details updated|تم تحديث بيانات العميل
Client added|تمت إضافة العميل
This client has contracts or invoices, so it cannot be deleted. The records must be kept.|لهذا العميل عقود أو فواتير، لذلك لا يمكن حذفه ويجب الاحتفاظ بسجلاته.
Choose a client.|اختر عميلاً.
Choose at least one unit.|اختر وحدة واحدة على الأقل.
Enter a valid start and end date.|أدخل تاريخ بداية ونهاية صحيحين.
The end date must be after the start date.|يجب أن يكون تاريخ النهاية بعد تاريخ البداية.
Enter a rent amount above zero.|أدخل قيمة إيجار أكبر من صفر.
Enter between 1 and 24 cheques.|أدخل عدداً بين 1 و24 شيكاً.
Unit {code} is held by contract {number} in this period.|الوحدة {code} مشغولة بالعقد {number} في هذه الفترة.
Enter the bank.|أدخل اسم البنك.
Draft contract {number} saved|تم حفظ مسودة العقد {number}
Contract {number} created|تم إنشاء العقد {number}
Only a draft can be activated.|يمكن تفعيل المسودة فقط.
Contract {number} activated|تم تفعيل العقد {number}
Contract details updated|تم تحديث بيانات العقد
Only a draft can be deleted. Terminate an active contract instead.|يمكن حذف المسودة فقط. أما العقد الساري فيتم إنهاؤه.
Only an active or expired contract can be renewed.|يمكن تجديد العقد الساري أو المنتهي فقط.
The renewal must start after the old contract started.|يجب أن يبدأ التجديد بعد بداية العقد القديم.
Renewed as contract {number}|تم التجديد بالعقد {number}
Renewal of contract {number}|تجديد للعقد {number}
Only an active or expired contract can be terminated.|يمكن إنهاء العقد الساري أو المنتهي فقط.
The termination date must be between the contract start and today.|يجب أن يكون تاريخ الإنهاء بين بداية العقد واليوم.
Contract terminated|تم إنهاء العقد
Deposit refund, contract {number}|رد مبلغ التأمين، العقد {number}
Security deposit of AED {amount} refunded|تم رد مبلغ تأمين قدره {amount} درهم
Private office rent, {units}, contract {number}, installment {seq} of {count}|إيجار مكتب خاص، {units}، العقد {number}، الدفعة {seq} من {count}
Dedicated desk rent, {units}, contract {number}, installment {seq} of {count}|إيجار مكتب مخصص، {units}، العقد {number}، الدفعة {seq} من {count}
Flexi desk access, {units}, contract {number}, installment {seq} of {count}|استخدام مكتب مرن، {units}، العقد {number}، الدفعة {seq} من {count}
Ejari desk and tenancy contract, {units}, contract {number}, installment {seq} of {count}|مكتب إيجاري وعقد إيجار، {units}، العقد {number}، الدفعة {seq} من {count}
Meeting room hire, {units}, contract {number}, installment {seq} of {count}|إيجار قاعة اجتماعات، {units}، العقد {number}، الدفعة {seq} من {count}
Tax invoice {number}|فاتورة ضريبية {number}
Tax invoice {number} issued for AED {amount}|صدرت الفاتورة الضريبية {number} بقيمة {amount} درهم
The due date cannot be before the invoice date.|لا يمكن أن يكون تاريخ الاستحقاق قبل تاريخ الفاتورة.
Each line needs a description, a quantity and a price above zero.|كل بند يحتاج إلى وصف وكمية وسعر أكبر من صفر.
A credit note can only be issued against an invoice.|يصدر الإشعار الدائن مقابل فاتورة فقط.
Enter an amount above zero.|أدخل مبلغاً أكبر من صفر.
Enter a reason.|أدخل السبب.
The credit note with VAT is AED {total}, but only AED {balance} is unpaid on this invoice.|قيمة الإشعار الدائن مع الضريبة {total} درهم، بينما المتبقي على الفاتورة {balance} درهم فقط.
Credit note {number} for {invoice}|إشعار دائن {number} للفاتورة {invoice}
Credit note {number} issued for AED {amount}|صدر الإشعار الدائن {number} بقيمة {amount} درهم
Receipt {number}|إيصال {number}
Payment of AED {amount} recorded, receipt {number}|تم تسجيل دفعة بقيمة {amount} درهم، الإيصال {number}
The payment date cannot be in the future.|لا يمكن أن يكون تاريخ الدفع في المستقبل.
The amount is more than the open balance of AED {balance}.|المبلغ أكبر من الرصيد المستحق وهو {balance} درهم.
Enter the cheque number.|أدخل رقم الشيك.
This installment has AED {balance} left to cover by cheque.|المتبقي من هذه الدفعة لتغطيته بشيك هو {balance} درهم.
This cheque number is already recorded for {bank}.|رقم الشيك مسجل من قبل لدى {bank}.
Cheque {number} added for AED {amount}|تمت إضافة الشيك {number} بقيمة {amount} درهم
Only a pending cheque can be deposited.|يمكن إيداع الشيك المعلق فقط.
The date cannot be in the future.|لا يمكن أن يكون التاريخ في المستقبل.
This cheque is dated {date}. It cannot be deposited before that day.|تاريخ هذا الشيك {date}، ولا يمكن إيداعه قبل ذلك اليوم.
The installment has only AED {balance} left, less than the cheque. Return the cheque to the client.|المتبقي من الدفعة {balance} درهم فقط، وهو أقل من قيمة الشيك. أعد الشيك إلى العميل.
Cheque {number} deposited|تم إيداع الشيك {number}
Deposit the cheque before marking it cleared.|أودع الشيك قبل تسجيل تحصيله.
The clearing date must be between the deposit date and today.|يجب أن يكون تاريخ التحصيل بين تاريخ الإيداع واليوم.
Cheque {number} cleared|تم تحصيل الشيك {number}
This cheque is already bounced or returned.|هذا الشيك مرتجع أو معاد من قبل.
Cheque {number} bounced|ارتجع الشيك {number}
Cheque {number} bounced, AED {amount} is owed again|ارتجع الشيك {number}، وأصبح مبلغ {amount} درهم مستحقاً من جديد
Only a pending cheque can be returned to the client.|يمكن إعادة الشيك المعلق فقط إلى العميل.
Cheque {number} returned to the client|أعيد الشيك {number} إلى العميل
Enter a description.|أدخل الوصف.
This expense comes from payroll and cannot be deleted here.|هذا المصروف ناتج عن مسير الرواتب ولا يمكن حذفه من هنا.
Expense reversed|عكس مصروف
Enter the employee name.|أدخل اسم الموظف.
Enter the job title.|أدخل المسمى الوظيفي.
Enter a basic salary above zero.|أدخل راتباً أساسياً أكبر من صفر.
A UAE IBAN starts with AE followed by 21 digits.|يبدأ رقم الآيبان الإماراتي بالحرفين AE ثم 21 رقماً.
Employee details updated|تم تحديث بيانات الموظف
Employee added|تمت إضافة الموظف
Enter a valid expiry date.|أدخل تاريخ انتهاء صحيحاً.
Enter the document number.|أدخل رقم الوثيقة.
Document updated|تم تحديث الوثيقة
Already checked in today.|تم تسجيل الحضور اليوم من قبل.
Check in first.|سجّل الحضور أولاً.
Already checked out today.|تم تسجيل الانصراف اليوم من قبل.
Enter a check-in time first.|أدخل وقت الحضور أولاً.
Check-out must be after check-in.|يجب أن يكون الانصراف بعد الحضور.
Choose an employee.|اختر موظفاً.
The end date cannot be before the start date.|لا يمكن أن يكون تاريخ النهاية قبل تاريخ البداية.
There is already a leave request for these dates.|يوجد طلب إجازة في هذه التواريخ.
This request was already decided.|تم البت في هذا الطلب من قبل.
Leave request approved|تمت الموافقة على طلب الإجازة
Leave request rejected|تم رفض طلب الإجازة
Only a pending request can be cancelled.|يمكن إلغاء الطلب المعلق فقط.
Salary advance, {name}|سلفة راتب، {name}
Salary advance of AED {amount} given|تم صرف سلفة بقيمة {amount} درهم
Payroll for this month was already run.|تم تشغيل رواتب هذا الشهر من قبل.
Payroll cannot be run for a future month.|لا يمكن تشغيل الرواتب لشهر قادم.
There are no active employees to pay.|لا يوجد موظفون على رأس العمل لصرف رواتبهم.
Staff salaries|رواتب الموظفين
Payroll {month}|رواتب {month}
Payroll {month} run|تم تشغيل رواتب {month}
Choose a room.|اختر قاعة.
The end time must be after the start time.|يجب أن يكون وقت النهاية بعد وقت البداية.
The room is already booked from {from} to {to}.|القاعة محجوزة من {from} إلى {to}.
Meeting room {code}, {date}, {from} to {to}|قاعة اجتماعات {code}، {date}، من {from} إلى {to}
This booking is already cancelled.|هذا الحجز ملغى من قبل.
The invoice for this booking is already paid, so the booking cannot be cancelled.|فاتورة هذا الحجز مدفوعة، لذلك لا يمكن إلغاؤه.
Booking cancelled|تم إلغاء الحجز
Files can be up to 4 MB.|الحد الأقصى لحجم الملف 4 ميجابايت.
File {name} attached|تم إرفاق الملف {name}
File {name} removed|تم حذف الملف {name}
Enter the user name.|أدخل اسم المستخدم.
The password needs at least 6 characters.|كلمة المرور تحتاج إلى 6 أحرف على الأقل.
Another user already uses this email.|يوجد مستخدم آخر بهذا البريد.
Link this user to an employee record.|اربط هذا المستخدم بسجل موظف.
You cannot remove your own owner access.|لا يمكنك إلغاء صلاحية المالك عن حسابك.
Enter the center name.|أدخل اسم المركز.
Alert days must be whole numbers between 1 and 365.|أيام التنبيه يجب أن تكون أرقاماً صحيحة بين 1 و365.
Enter whole numbers between 0 and 365.|أدخل أرقاماً صحيحة بين 0 و365.
The shift must end after it starts.|يجب أن ينتهي الدوام بعد بدايته.
Enter a VAT rate between 0 and 100.|أدخل نسبة ضريبة بين 0 و100.
The number format must contain {example} for the running number.|يجب أن يحتوي شكل الرقم على {example} للرقم المتسلسل.
Settings updated|تم تحديث الإعدادات
Owner|المالك
Center manager|مدير المركز
Accountant|المحاسب
Receptionist|موظف الاستقبال
Employee|الموظف
Everything, including settings and users|كل شيء، بما في ذلك الإعدادات والمستخدمون
Units, clients, contracts, alerts and reports|الوحدات والعملاء والعقود والتنبيهات والتقارير
Invoices, payments, cheques and payroll|الفواتير والمدفوعات والشيكات والرواتب
Clients, new contracts, alerts and check-in|العملاء والعقود الجديدة والتنبيهات وتسجيل الحضور
Own attendance, leave and payslips|حضوره وإجازاته وقسائم راتبه فقط
United Arab Emirates|الإمارات العربية المتحدة
India|الهند
Pakistan|باكستان
Egypt|مصر
Jordan|الأردن
Syria|سوريا
Philippines|الفلبين
Lebanon|لبنان
Sudan|السودان
Bangladesh|بنغلاديش
Emirates NBD|بنك الإمارات دبي الوطني
Sharjah Islamic Bank|مصرف الشارقة الإسلامي
Abu Dhabi Commercial Bank|بنك أبوظبي التجاري
Mashreq|بنك المشرق
Dubai Islamic Bank|بنك دبي الإسلامي
RAKBANK|بنك رأس الخيمة الوطني
Management|الإدارة
Finance|المالية
Front office|المكتب الأمامي
Operations assistant|مساعد عمليات
Operations|العمليات
Sales executive|مسؤول مبيعات
Sales|المبيعات
Public relations officer|مسؤول علاقات حكومية
Government services|الخدمات الحكومية
Administration assistant|مساعد إداري
Maintenance technician|فني صيانة
Arkan Business Center|مركز أركان للأعمال
Demo Bank|بنك تجريبي
Insufficient funds|الرصيد غير كافٍ
Client moved to another location|انتقل العميل إلى موقع آخر
Opening balance|الرصيد الافتتاحي
Building owner|مالك المبنى
Online advertising|إعلانات إلكترونية
Advertising agency|وكالة إعلانات
Electricity, water and internet|كهرباء ومياه وإنترنت
Utility providers|مزودو المرافق
Air conditioning and cleaning|تكييف ونظافة
Maintenance company|شركة صيانة
Pantry and office supplies|مستلزمات الضيافة والمكتب
Local supplier|مورد محلي
Typing and document clearing services|خدمات الطباعة وتخليص المعاملات
Medical certificate provided|تم تقديم شهادة طبية
Family visit|زيارة عائلية
Personal matter|ظرف شخصي
Client asked for a call back this week|طلب العميل معاودة الاتصال هذا الأسبوع
Send WhatsApp|إرسال واتساب
Your role does not allow this action.|صلاحيتك لا تسمح بهذا الإجراء.
This is not a valid Arkan ERP export file. Nothing was changed.|هذا ليس ملف تصدير صالحاً من نظام أركان. لم يتغير شيء.
Dashboard|لوحة المتابعة
Alerts|التنبيهات
Units|الوحدات
Contracts|العقود
Clients|العملاء
Accounting|المحاسبة
Reports|التقارير
Staff|الموظفون
Settings|الإعدادات
My workspace|مساحتي
Skip to content|انتقل إلى المحتوى
Close menu|إغلاق القائمة
Main menu|القائمة الرئيسية
Sign out|تسجيل الخروج
Open menu|فتح القائمة
{n} open alerts|التنبيهات المفتوحة: {n}
This browser blocks storage, so changes will be lost when you refresh. Use a normal window instead of a private one.|هذا المتصفح يمنع التخزين، لذلك ستفقد التغييرات عند تحديث الصفحة. استخدم نافذة عادية بدلاً من النافذة الخاصة.
This page does not exist|هذه الصفحة غير موجودة
The link may be old or mistyped.|قد يكون الرابط قديماً أو مكتوباً بشكل خاطئ.
Go to the dashboard|الذهاب إلى لوحة المتابعة
You do not have access to this page|لا تملك صلاحية لهذه الصفحة
Your role does not include it. Sign in with another demo account to see it.|صلاحيتك لا تشملها. ادخل بحساب تجريبي آخر لرؤيتها.
Client|العميل
Contract|العقد
Invoice|الفاتورة
Search clients, contracts, units|ابحث عن عميل أو عقد أو وحدة
Search results|نتائج البحث
Nothing matches your search.|لا توجد نتائج مطابقة.
This screen could not be shown|تعذر عرض هذه الشاشة
Your data is safe. Try again, or go back to the dashboard.|بياناتك محفوظة. حاول مرة أخرى أو عد إلى لوحة المتابعة.
Try again|حاول مرة أخرى
January|يناير
February|فبراير
March|مارس
April|أبريل
May|مايو
June|يونيو
July|يوليو
August|أغسطس
September|سبتمبر
October|أكتوبر
November|نوفمبر
December|ديسمبر
Other|أخرى
Invoices|الفواتير
Payments received|المدفوعات المستلمة
Cheques|الشيكات
Expenses|المصروفات
General ledger|دفتر الأستاذ العام
Chart of accounts|دليل الحسابات
Period|الفترة
This month|هذا الشهر
Last month|الشهر الماضي
Last 3 months|آخر 3 أشهر
Last 12 months|آخر 12 شهراً
Custom dates|تواريخ مخصصة
From|من
To|إلى
New invoice|فاتورة جديدة
Search number or client|ابحث بالرقم أو العميل
Show|عرض
All invoices|كل الفواتير
Unpaid|غير مدفوعة
Overdue|متأخر
Credit notes|الإشعارات الدائنة
Show all invoices|عرض كل الفواتير
No invoices to show|لا توجد فواتير للعرض
Contract invoices are issued by themselves on the due date. Use New invoice for other services.|تصدر فواتير العقود تلقائياً في تاريخ الاستحقاق. استخدم زر فاتورة جديدة للخدمات الأخرى.
Number|الرقم
Date|التاريخ
Before VAT|قبل الضريبة
Total|الإجمالي
Status|الحالة
Actions|الإجراءات
Pay|سداد
Credit note|إشعار دائن
New tax invoice|فاتورة ضريبية جديدة
Issue invoice|إصدار الفاتورة
Tax invoice {number} issued|صدرت الفاتورة الضريبية {number}
Search clients|ابحث عن عميل
Invoice date|تاريخ الفاتورة
Due date|تاريخ الاستحقاق
Income account|حساب الإيراد
Description|الوصف
Quantity|الكمية
Price (AED)|السعر (درهم)
Remove line|حذف البند
Add line|إضافة بند
VAT {rate}%|ضريبة القيمة المضافة {rate}%
Note on the invoice|ملاحظة على الفاتورة
Credit note for {number}|إشعار دائن للفاتورة {number}
Issue credit note|إصدار الإشعار الدائن
Credit note {number} issued|صدر الإشعار الدائن {number}
Unpaid on this invoice|المتبقي على هذه الفاتورة
Amount before VAT (AED)|المبلغ قبل الضريبة (درهم)
With VAT|مع الضريبة
Reason|السبب
Record payment|تسجيل دفعة
Search receipt, client or reference|ابحث بالإيصال أو العميل أو المرجع
Method|طريقة الدفع
All methods|كل الطرق
No payments to show|لا توجد مدفوعات للعرض
Press Record payment when a client pays.|اضغط على تسجيل دفعة عندما يسدد العميل.
Receipt|الإيصال
Reference|المرجع
Amount|المبلغ
Who is paying?|من الذي يدفع؟
Continue|متابعة
AED {amount} invoiced and unpaid|{amount} درهم مفوترة وغير مدفوعة
Future payments only|دفعات قادمة فقط
To deposit today|للإيداع اليوم
cheques|عدد الشيكات
Pending|معلق
At the bank|لدى البنك
Bounced|مرتجع
Search number, bank or client|ابحث بالرقم أو البنك أو العميل
All statuses|كل الحالات
Deposited|تم الإيداع
Cleared|تم التحصيل
Returned|أعيد للعميل
No cheques to show|لا توجد شيكات للعرض
Add cheques from the contract page, or choose the post-dated cheques plan for a new contract.|أضف الشيكات من صفحة العقد، أو اختر خطة الشيكات المؤجلة عند إنشاء عقد جديد.
Bank|البنك
Cheque date|تاريخ الشيك
Add expense|إضافة مصروف
Category|الفئة
All categories|كل الفئات
No expenses in this period|لا توجد مصروفات في هذه الفترة
Change the period, or add an expense.|غيّر الفترة أو أضف مصروفاً.
Attachments ({n})|المرفقات ({n})
Delete expense|حذف المصروف
Attachments|المرفقات
Delete this expense?|حذف هذا المصروف؟
The expense is removed and a reversing entry is posted to the ledger.|سيُحذف المصروف ويُسجل قيد عكسي في دفتر الأستاذ.
Expense deleted|تم حذف المصروف
Save expense|حفظ المصروف
Expense saved|تم حفظ المصروف
VAT paid (AED)|الضريبة المدفوعة (درهم)
Set to 0 if the supplier did not charge VAT.|اجعلها 0 إذا لم يفرض المورد ضريبة.
Supplier|المورد
After saving, attach the receipt with the paper clip button in the list.|بعد الحفظ، أرفق الإيصال من زر المشبك في القائمة.
Account|الحساب
All accounts|كل الحسابات
No entries in this period|لا توجد قيود في هذه الفترة
Every invoice, payment and expense posts here by itself.|كل فاتورة ودفعة ومصروف تُسجل هنا تلقائياً.
Entry|القيد
Debit|مدين
Credit|دائن
Asset|أصل
Liability|التزام
Equity|حقوق ملكية
Income|إيراد
Expense|مصروف
Chart of accounts and balances today|دليل الحسابات والأرصدة اليوم
Code|الرمز
Type|النوع
VAT|ضريبة القيمة المضافة
Today|اليوم
Tomorrow|غداً
In {n} days|بعد {n} يوم
1 day late|متأخر يوماً واحداً
{n} days late|متأخر {n} يوم
Email text copied. Paste it into your email.|تم نسخ نص البريد. الصقه في رسالتك.
The browser did not allow copying.|لم يسمح المتصفح بالنسخ.
Contacted on {date}|تم التواصل في {date}
Snoozed until {date}|مؤجل حتى {date}
Mark as contacted|تم التواصل
The alert is active again|عاد التنبيه إلى القائمة المفتوحة
Wake up|إلغاء التأجيل
Snoozed for 7 days. Find it in the Snoozed tab.|تم التأجيل 7 أيام. ستجده في تبويب المؤجلة.
Snooze 7 days|تأجيل 7 أيام
Copy email text|نسخ نص البريد
Open|فتح
Open alerts|المفتوحة
WhatsApp message|رسالة واتساب
WhatsApp reminder|تذكير عبر واتساب
Phone number|رقم الهاتف
This is a demo number that reaches nobody. Type your own number to receive the message.|هذا رقم تجريبي لا يصل إلى أحد. اكتب رقمك لتستلم الرسالة.
Message language|لغة الرسالة
Message, edit it as you like|الرسالة، عدّلها كما تريد
Mark this alert as contacted today|تسجيل أنه تم التواصل اليوم
Cancel|إلغاء
Open WhatsApp|فتح واتساب
Save|حفظ
Saved. The alert stays until the issue is solved.|تم الحفظ. يبقى التنبيه حتى تُحل المشكلة.
Note|ملاحظة
What did the client say?|ماذا قال العميل؟
An alert leaves this list only when the issue is solved: renewed, paid, cleared or updated.|يخرج التنبيه من القائمة فقط عند حل المشكلة: بالتجديد أو السداد أو التحصيل أو التحديث.
Not contacted yet|لم يتم التواصل بعد
Snoozed|مؤجلة
Search by client or unit|ابحث بالعميل أو الوحدة
Alert type|نوع التنبيه
All types|كل الأنواع
Payments|المدفوعات
Licenses and documents|الرخص والوثائق
Nothing is snoozed|لا توجد تنبيهات مؤجلة
No alerts here|لا توجد تنبيهات هنا
Alerts you snooze wait here for 7 days, then return to the open list.|التنبيهات المؤجلة تنتظر هنا 7 أيام ثم تعود إلى القائمة المفتوحة.
Contracts, payments, cheques and licenses that need attention will appear here.|ستظهر هنا العقود والمدفوعات والشيكات والرخص التي تحتاج إلى متابعة.
Bahrain|البحرين
China|الصين
France|فرنسا
Germany|ألمانيا
Iran|إيران
Iraq|العراق
Italy|إيطاليا
Kuwait|الكويت
Morocco|المغرب
Nepal|نيبال
Oman|عُمان
Palestine|فلسطين
Russia|روسيا
Saudi Arabia|السعودية
Sri Lanka|سريلانكا
Tunisia|تونس
Turkey|تركيا
Ukraine|أوكرانيا
United Kingdom|المملكة المتحدة
United States|الولايات المتحدة
Yemen|اليمن
Other country|دولة أخرى
Expired|منتهٍ
Expiring soon|ينتهي قريباً
{n} clients shown|عدد العملاء المعروضين: {n}
Add client|إضافة عميل
Search name, contact, phone or license|ابحث بالاسم أو المسؤول أو الهاتف أو الرخصة
All clients|كل العملاء
With overdue payments|عليهم دفعات متأخرة
License ending or expired|رخصة تنتهي قريباً أو منتهية
Without an active contract|بدون عقد سارٍ
No clients to show|لا يوجد عملاء للعرض
Change the search or the filter to see more clients.|غيّر البحث أو التصفية لرؤية عملاء أكثر.
Add a client, then create their first contract.|أضف عميلاً ثم أنشئ عقده الأول.
Company|الشركة
Contact person|الشخص المسؤول
Phone|الهاتف
License expiry|انتهاء الرخصة
Open balance|الرصيد المستحق
Edit client|تعديل العميل
Save client|حفظ العميل
Client saved|تم حفظ العميل
Company name|اسم الشركة
Company name in Arabic|اسم الشركة بالعربية
Contact person in Arabic|الشخص المسؤول بالعربية
WhatsApp reminders go to this number.|تُرسل تذكيرات واتساب إلى هذا الرقم.
Email|البريد الإلكتروني
Trade license number|رقم الرخصة التجارية
TRN (tax number)|الرقم الضريبي
15 digits. Leave empty if not registered for VAT.|15 رقماً. اتركه فارغاً إذا لم يكن مسجلاً في الضريبة.
Nationality of signatory|جنسية المفوض بالتوقيع
Notes|ملاحظات
This client no longer exists|هذا العميل لم يعد موجوداً
It may have been deleted.|ربما تم حذفه.
New contract|عقد جديد
WhatsApp|واتساب
Edit|تعديل
Delete|حذف
Paid so far|المدفوع حتى الآن
Units now|الوحدات الحالية
Needs attention|يحتاج إلى متابعة
No contracts yet|لا توجد عقود بعد
Create the first contract to start tracking rent and renewals.|أنشئ العقد الأول لبدء متابعة الإيجار والتجديد.
Start date|تاريخ البداية
End date|تاريخ النهاية
Rent|الإيجار
No invoices yet.|لا توجد فواتير بعد.
Tax invoice|فاتورة ضريبية
Total with VAT|الإجمالي مع الضريبة
No payments recorded yet.|لم تُسجل مدفوعات بعد.
Company details|بيانات الشركة
Alert history|سجل التنبيهات
Contacted|تم التواصل
Calls, messages and snoozes for this client will be listed here.|ستظهر هنا الاتصالات والرسائل والتأجيلات الخاصة بهذا العميل.
Delete this client?|حذف هذا العميل؟
The client and their files are removed. This cannot be undone.|سيُحذف العميل وملفاته، ولا يمكن التراجع عن ذلك.
Client deleted|تم حذف العميل
Ends|ينتهي
{n} contracts shown, {amount} overdue|عدد العقود المعروضة: {n}، المتأخر: {amount}
{n} contracts shown|عدد العقود المعروضة: {n}
Search number, client or unit|ابحث بالرقم أو العميل أو الوحدة
Current contracts|العقود الحالية
Active|سارٍ
Draft|مسودة
Renewed|تم التجديد
Terminated|تم الإنهاء
Ending within|ينتهي خلال
Any end date|أي تاريخ نهاية
Ends within {n} days|ينتهي خلال {n} يوم
Overdue only|المتأخرة فقط
Clear filters|مسح التصفية
No contracts match|لا توجد عقود مطابقة
Change or clear the filters to see more contracts.|غيّر التصفية أو امسحها لرؤية عقود أكثر.
Contract renewed. The old alert is closed.|تم تجديد العقد وأُغلق التنبيه القديم.
Draft saved|تم حفظ المسودة
Contract created|تم إنشاء العقد
Renew contract {number}|تجديد العقد {number}
Renew contract|تجديد العقد
Save draft|حفظ المسودة
Create contract|إنشاء العقد
Old contract ends|نهاية العقد القديم
License {number}|الرخصة {number}
Add a new client|إضافة عميل جديد
Unit type|نوع الوحدة
{n} free in this period|المتاح في هذه الفترة: {n}
Duration|المدة
1 month|شهر واحد
{n} months|{n} شهر
Rent for the whole period (AED)|إيجار المدة كاملة (درهم)
Before VAT. VAT {rate}% is added.|قبل الضريبة. تُضاف ضريبة القيمة المضافة {rate}%.
Extra security deposit (AED)|تأمين إضافي (درهم)
Security deposit (AED)|مبلغ التأمين (درهم)
AED {amount} is already held and carries over.|يوجد تأمين محتجز بقيمة {amount} درهم وينتقل إلى العقد الجديد.
No VAT on deposits.|لا ضريبة على مبلغ التأمين.
Payment plan|خطة الدفع
Number of cheques|عدد الشيكات
First cheque number|رقم أول شيك
The next numbers are filled in order. Leave empty to add cheques later.|تُملأ الأرقام التالية بالتسلسل. اتركه فارغاً لإضافة الشيكات لاحقاً.
Ejari or tenancy contract number|رقم عقد إيجاري أو عقد الإيجار
Save as draft|حفظ كمسودة
A draft does not hold the unit and creates no invoices.|المسودة لا تحجز الوحدة ولا تصدر فواتير.
Payment schedule|جدول الدفعات
This contract no longer exists|هذا العقد لم يعد موجوداً
It may have been a draft that was deleted.|ربما كان مسودة وتم حذفها.
All contracts|كل العقود
{n} days ago|قبل {n} يوم
{n} days left|متبقٍ {n} يوم
Rent before VAT|الإيجار قبل الضريبة
Security deposit held|التأمين المحتجز
Trade license|الرخصة التجارية
Terminated on|تاريخ الإنهاء
Renew|تجديد
Add cheque|إضافة شيك
Contract activated|تم تفعيل العقد
Activate|تفعيل
Print summary|طباعة الملخص
Print tax invoice|طباعة الفاتورة الضريبية
Terminate|إنهاء
Delete draft|حذف المسودة
Total with VAT and deposit|الإجمالي مع الضريبة والتأمين
Paid|مدفوع
Details|التفاصيل
No schedule yet|لا يوجد جدول بعد
Activate the draft to create the payment schedule.|فعّل المسودة لإنشاء جدول الدفعات.
Payment|الدفعة
Security deposit|مبلغ التأمين
Installment {n}|الدفعة {n}
Tax invoice issued|صدرت الفاتورة الضريبية
No cheques on this contract.|لا توجد شيكات على هذا العقد.
Contract history|سجل العقد
This contract|هذا العقد
Delete this draft?|حذف هذه المسودة؟
The draft and its files are removed. This cannot be undone.|ستُحذف المسودة وملفاتها، ولا يمكن التراجع عن ذلك.
Draft deleted|تم حذف المسودة
Edit contract details|تعديل بيانات العقد
Saved|تم الحفظ
Dates, rent and units cannot change after a contract is created. Renew or terminate it instead.|لا يمكن تغيير التواريخ أو الإيجار أو الوحدات بعد إنشاء العقد. جدّده أو أنهِه بدلاً من ذلك.
Terminate contract {number}|إنهاء العقد {number}
Terminate contract|إنهاء العقد
Contract terminated. The unit is free.|تم إنهاء العقد وأصبحت الوحدة متاحة.
The unit becomes free and payments due after this date are cancelled. Money already owed stays on the client balance.|تصبح الوحدة متاحة وتُلغى الدفعات المستحقة بعد هذا التاريخ. المبالغ المستحقة سابقاً تبقى على العميل.
Termination date|تاريخ الإنهاء
Refund the security deposit of AED {amount} by bank transfer|رد مبلغ التأمين {amount} درهم بتحويل بنكي
and {n} more|و{n} أخرى
Offices|المكاتب
Dedicated desks|المكاتب المخصصة
Flexi desks|المكاتب المرنة
Ejari desks|مكاتب إيجاري
Meeting rooms|قاعات الاجتماعات
Today is {date}|اليوم {date}
Active contracts|العقود السارية
Ending in the next 30 days|تنتهي خلال 30 يوماً
Total overdue|إجمالي المتأخر
payments|عدد الدفعات
Collected this month|المحصّل هذا الشهر
Staff present today|الحاضرون اليوم
See all {n} alerts|عرض كل التنبيهات ({n})
Nothing needs attention|لا شيء يحتاج إلى متابعة
Occupancy by unit type|الإشغال حسب نوع الوحدة
Occupied|مشغول
Free|متاح
Revenue, last 12 months|الإيرادات، آخر 12 شهراً
Profit and loss|الأرباح والخسائر
Revenue by month, before VAT|الإيرادات الشهرية قبل الضريبة
Contract PDF|نسخة العقد
Tax certificate|شهادة الضريبة
File attached|تم إرفاق الملف
Download {name}|تنزيل {name}
Delete {name}|حذف {name}
File removed|تم حذف الملف
No files yet. Attach PDF or image files up to 4 MB.|لا توجد ملفات بعد. أرفق مستندات أو صوراً حتى 4 ميجابايت.
File type|نوع الملف
Attach file|إرفاق ملف
Files|الملفات
Activity log|سجل النشاط
System|النظام
Nothing recorded yet.|لم يُسجل شيء بعد.
Annual leave|إجازة سنوية
Sick leave|إجازة مرضية
Unpaid leave|إجازة بدون راتب
Other leave|إجازة أخرى
Daily attendance|الحضور اليومي
Monthly report|التقرير الشهري
Leave requests|طلبات الإجازة
Employees|الموظفون
Payroll|الرواتب
Present|حاضر
Late|متأخر
On leave|في إجازة
Not checked in yet|لم يسجلوا الحضور بعد
Absent|غائب
Attendance sheet|كشف الحضور
Previous day|اليوم السابق
Next day|اليوم التالي
No employees yet|لا يوجد موظفون بعد
Add employees first, then record their attendance.|أضف الموظفين أولاً ثم سجّل حضورهم.
Check in|تسجيل الحضور
Check out|تسجيل الانصراف
{name} checked in|تم تسجيل حضور {name}
{name} checked out|تم تسجيل انصراف {name}
Correct times for {name}|تصحيح أوقات {name}
Shift starts at {start} and ends at {end}. Arrivals more than {grace} minutes late count as late.|يبدأ الدوام {start} وينتهي {end}. يُحسب تأخيراً الوصول بعد أكثر من {grace} دقيقة.
Correct attendance|تصحيح الحضور
Attendance saved|تم حفظ الحضور
24-hour time. Leave both empty to remove the record.|الوقت بنظام 24 ساعة. اترك الحقلين فارغين لحذف السجل.
Month|الشهر
Days present|أيام الحضور
Late arrivals|مرات التأخير
Left early|انصراف مبكر
Absent days|أيام الغياب
Leave days|أيام الإجازة
Hours worked|ساعات العمل
Attendance in {month}|الحضور في {month}
Export CSV|تصدير جدول
{name}, day by day|{name}، يوماً بيوم
Close|إغلاق
Attendance|الحضور
No records|لا توجد سجلات
Attendance for this month will appear here.|سيظهر هنا حضور هذا الشهر.
New request|طلب جديد
No leave requests|لا توجد طلبات إجازة
Employees send requests from their own workspace.|يرسل الموظفون الطلبات من مساحتهم الخاصة.
Days left this year|المتبقي هذا العام
Leave approved|تمت الموافقة على الإجازة
Approve|موافقة
Leave rejected|تم رفض الإجازة
Reject|رفض
Annual leave balance this year|رصيد الإجازة السنوية هذا العام
Entitled|المستحق
Used|المستخدم
Left|المتبقي
Days|الأيام
Request leave|طلب إجازة
Send request|إرسال الطلب
Leave request sent|تم إرسال طلب الإجازة
Search employees|ابحث عن موظف
{n} of {total} annual leave days left this year.|المتبقي من الإجازة السنوية هذا العام: {n} من {total} يوم.
Unpaid days are deducted from the salary.|تُخصم الأيام غير المدفوعة من الراتب.
First day|أول يوم
Last day|آخر يوم
Current staff|الموظفون الحاليون
Former staff|الموظفون السابقون
Add employee|إضافة موظف
No employees to show|لا يوجد موظفون للعرض
Employees you add or mark as former appear here.|يظهر هنا الموظفون الذين تضيفهم أو تسجل مغادرتهم.
Name|الاسم
Job title|المسمى الوظيفي
Department|القسم
Joined|تاريخ الالتحاق
Monthly salary|الراتب الشهري
Next document to expire|أقرب وثيقة تنتهي
Edit employee|تعديل الموظف
Save employee|حفظ الموظف
Employee saved|تم حفظ الموظف
Full name|الاسم الكامل
Name in Arabic|الاسم بالعربية
Join date|تاريخ الالتحاق
Basic salary (AED per month)|الراتب الأساسي (درهم شهرياً)
Allowances (AED per month)|البدلات (درهم شهرياً)
Works here now|على رأس العمل
Untick when the employee leaves. Their records stay.|أزل العلامة عند مغادرة الموظف. تبقى سجلاته محفوظة.
This employee no longer exists|هذا الموظف لم يعد موجوداً
All employees|كل الموظفين
Give advance|صرف سلفة
Days present this month|أيام الحضور هذا الشهر
Late arrivals this month|مرات التأخير هذا الشهر
Absent days this month|أيام الغياب هذا الشهر
Annual leave left|المتبقي من الإجازة السنوية
Basic salary|الراتب الأساسي
Allowances|البدلات
Payslips|قسائم الراتب
No payslips yet.|لا توجد قسائم راتب بعد.
Documents|الوثائق
Not recorded|غير مسجل
Update {name}|تحديث {name}
Advances|السلف
Deducted|تم الخصم
To deduct|للخصم
No advances given.|لم تُصرف سلف.
Document saved|تم حفظ الوثيقة
Expiry date|تاريخ الانتهاء
Save advance|حفظ السلفة
Advance saved. It will be deducted in the next payroll.|تم حفظ السلفة وستُخصم في الرواتب القادمة.
Amount (AED)|المبلغ (درهم)
Gross|الإجمالي
Deductions|الخصومات
Net salary|صافي الراتب
Payslip|قسيمة الراتب
Payroll for {month}|رواتب {month}
Run payroll|تشغيل الرواتب
This month is not finished. Absences after today will not be deducted if you run it now.|لم ينتهِ هذا الشهر. إذا شغّلت الرواتب الآن فلن يُخصم الغياب بعد اليوم.
Nobody to pay this month|لا توجد رواتب لهذا الشهر
No active employee had joined by the end of this month.|لم يكن أي موظف قد التحق قبل نهاية هذا الشهر.
Basic|الأساسي
Absence|الغياب
Other deductions|خصومات أخرى
Other deductions for {name}|خصومات أخرى على {name}
Total to pay|إجمالي المطلوب صرفه
One day of absence or unpaid leave costs 1/30 of basic salary and allowances.|يوم الغياب أو الإجازة بدون راتب يساوي 1/30 من الراتب الأساسي والبدلات.
Payroll history|سجل الرواتب
No payroll has been run yet.|لم يتم تشغيل أي رواتب بعد.
Paid on|تاريخ الصرف
Net paid|الصافي المصروف
Run payroll for {month}|تشغيل رواتب {month}
Payroll done. Payslips are ready and the expense is posted.|تم تشغيل الرواتب. القسائم جاهزة وتم تسجيل المصروف.
{n} employees will be paid a total of|عدد الموظفين: {n}، وإجمالي الصرف
Payslips are created and the salary expense is posted to accounting. A month can be run only once.|تُنشأ القسائم ويُسجل مصروف الرواتب في المحاسبة. يمكن تشغيل الشهر مرة واحدة فقط.
by {name}|بواسطة {name}
IBAN|الآيبان
of {n} days|من {n} يوم
{used} of {total} Ejari desks are taken today. Gold desks need a renewal call.|{used} من {total} مكتب إيجاري مشغول اليوم. المكاتب الذهبية تحتاج إلى اتصال للتجديد.
Every desk, contract and renewal of the center in one place.|كل مكتب وعقد وتجديد في المركز في مكان واحد.
Sign in|تسجيل الدخول
Choose a demo account to enter. The password for all of them is demo123.|اختر حساباً تجريبياً للدخول. كلمة المرور لجميعها demo123.
Password|كلمة المرور
The email or password is not correct. Check them and try again.|البريد أو كلمة المرور غير صحيحة. تحقق منهما وحاول مرة أخرى.
Test version. All data is invented and stays in this browser.|نسخة تجريبية. كل البيانات غير حقيقية وتبقى في هذا المتصفح.
One payment|دفعة واحدة
Quarterly|كل 3 أشهر
Monthly|شهرياً
Post-dated cheques|شيكات مؤجلة
Bank transfer|تحويل بنكي
Cash|نقداً
Card|بطاقة
Cheque|شيك
First Abu Dhabi Bank|بنك أبوظبي الأول
Abu Dhabi Islamic Bank|مصرف أبوظبي الإسلامي
Commercial Bank of Dubai|بنك دبي التجاري
Other bank|بنك آخر
Save payment|حفظ الدفعة
Payment saved, receipt {number}|تم حفظ الدفعة، الإيصال {number}
Pay first|سدد أولاً
Anything above this amount goes to the next oldest payments.|أي مبلغ زائد يذهب إلى أقدم الدفعات التالية.
With VAT. A part payment is fine.|مع الضريبة. يمكن سداد جزء من المبلغ.
Payment date|تاريخ الدفع
For a cheque, use Add cheque on the contract.|للشيك، استخدم إضافة شيك من صفحة العقد.
Save cheque|حفظ الشيك
Cheque saved|تم حفظ الشيك
This cheque pays|هذا الشيك يسدد
Cheque number|رقم الشيك
Cheque deposited|تم إيداع الشيك
Deposit|إيداع
Cheque cleared|تم تحصيل الشيك
Mark cleared|تم التحصيل
Return to client|إعادة إلى العميل
Mark bounced|تسجيل ارتجاع
Mark cheque {number} as bounced|تسجيل ارتجاع الشيك {number}
Cheque bounced. The amount is owed again and an alert was raised.|ارتجع الشيك. أصبح المبلغ مستحقاً من جديد وتم إصدار تنبيه.
AED {amount} goes back to the client balance.|يعود مبلغ {amount} درهم إلى رصيد العميل المستحق.
Reason from the bank|السبب من البنك
Return cheque {number}?|إعادة الشيك {number}؟
The cheque is removed from the schedule and the installment is no longer covered.|يُزال الشيك من الجدول ولا تعود الدفعة مغطاة.
Cheque returned|أعيد الشيك
Your login is not linked to an employee record|حسابك غير مرتبط بسجل موظف
Ask the owner to link it in Settings, Users.|اطلب من المالك ربطه من الإعدادات، المستخدمون.
You are checked out|تم تسجيل انصرافك
You are checked in|تم تسجيل حضورك
Hello, {name}|مرحباً، {name}
Your day is complete. See you next time.|اكتمل يومك. نراك قريباً.
Note (optional)|ملاحظة (اختيارية)
My leave|إجازاتي
Press Request leave to send one to your manager.|اضغط على طلب إجازة لإرسال طلب إلى مديرك.
Request cancelled|تم إلغاء الطلب
Cancel request|إلغاء الطلب
My payslips|قسائم راتبي
Your payslip appears here after payroll is run.|تظهر قسيمتك هنا بعد تشغيل الرواتب.
My attendance|حضوري
Back|رجوع
Print or save PDF|طباعة أو حفظ كملف
This document no longer exists|هذا المستند لم يعد موجوداً
License|الرخصة
Tax credit note|إشعار دائن ضريبي
Against invoice|مقابل الفاتورة
Bill to|فاتورة إلى
Price|السعر
Total before VAT|الإجمالي قبل الضريبة
Paid and credited|المدفوع والمخصوم
Balance due|المبلغ المستحق
Bank details for payment|بيانات البنك للسداد
Account name|اسم الحساب
Received from|استلمنا من
For|مقابل
Total received|إجمالي المستلم
Contract summary|ملخص العقد
Printed on|تاريخ الطباعة
For the center|عن المركز
For the client|عن العميل
Absence ({n} days)|الغياب ({n} يوم)
Unpaid leave ({n} days)|إجازة بدون راتب ({n} يوم)
TRN|الرقم الضريبي
Receivables aging|أعمار الديون
Collections|التحصيلات
VAT summary|ملخص الضريبة
Cash and bank book|دفتر الصندوق والبنك
Total income|إجمالي الإيرادات
Total expenses|إجمالي المصروفات
Net profit|صافي الربح
Profit and loss by month, in AED before VAT|الأرباح والخسائر شهرياً، بالدرهم قبل الضريبة
Last {n} months|آخر {n} شهر
{n} days|{n} يوم
Overdue by client and age|المتأخرات حسب العميل والمدة
Nobody is late|لا يوجد متأخرون
Every payment that has fallen due is paid or covered by a cheque.|كل دفعة مستحقة مدفوعة أو مغطاة بشيك.
Payments covered by a cheque in hand are not counted as overdue.|الدفعات المغطاة بشيك في اليد لا تُحسب متأخرة.
Money collected|المبالغ المحصلة
No payments in this period|لا توجد مدفوعات في هذه الفترة
Choose a longer period to see more.|اختر فترة أطول لرؤية المزيد.
Sales, tax invoices|المبيعات، الفواتير الضريبية
Less credit notes|ناقص الإشعارات الدائنة
Output VAT|ضريبة المخرجات
Purchases with VAT|المشتريات الخاضعة للضريبة
Input VAT|ضريبة المدخلات
VAT summary for the period|ملخص ضريبة القيمة المضافة للفترة
Amount before VAT|المبلغ قبل الضريبة
Net VAT to pay|صافي الضريبة المستحقة للدفع
Net VAT to recover|صافي الضريبة القابلة للاسترداد
Item|البند
A guide for the VAT return, based on invoice dates. Your accountant should check it before filing.|دليل للإقرار الضريبي حسب تواريخ الفواتير. يجب أن يراجعه المحاسب قبل التقديم.
Cash and bank together|الصندوق والبنك معاً
In|وارد
Out|صادر
Balance|الرصيد
Closing balance|الرصيد الختامي
Report|تقرير
AED|درهم
Center profile|بيانات المركز
Alerts and hours|التنبيهات والدوام
Invoices and numbers|الفواتير والأرقام
Users and roles|المستخدمون والصلاحيات
Language and data|اللغة والبيانات
Settings saved|تم حفظ الإعدادات
Save settings|حفظ الإعدادات
The logo can be up to 1 MB.|الحد الأقصى لحجم الشعار 1 ميجابايت.
New logo|الشعار الجديد
Change logo|تغيير الشعار
Use the Arkan logo|استخدام شعار أركان
A transparent PNG for dark backgrounds works best.|الأفضل صورة بخلفية شفافة تناسب الخلفيات الداكنة.
Center name|اسم المركز
Center name in Arabic|اسم المركز بالعربية
Address|العنوان
Address in Arabic|العنوان بالعربية
Printed on every tax invoice. The demo number is not real.|يُطبع على كل فاتورة ضريبية. الرقم التجريبي غير حقيقي.
Sunday|الأحد
Monday|الاثنين
Tuesday|الثلاثاء
Wednesday|الأربعاء
Thursday|الخميس
Friday|الجمعة
Saturday|السبت
Contract alerts, days before the end|تنبيهات العقود، عدد الأيام قبل النهاية
Separate with commas, for example 60, 30, 14, 7. The largest number decides when a contract becomes Expiring soon.|افصل بينها بفواصل، مثل 60، 30، 14، 7. أكبر رقم يحدد متى يصبح العقد قريب الانتهاء.
Payment due alert, days before|تنبيه الدفعة المستحقة، عدد الأيام قبلها
Trade license alert, days before|تنبيه الرخصة التجارية، عدد الأيام قبلها
Employee document alert, days before|تنبيه وثائق الموظفين، عدد الأيام قبلها
Late after, minutes|يُحسب متأخراً بعد (دقيقة)
Shift starts|بداية الدوام
Shift ends|نهاية الدوام
Weekly days off|أيام العطلة الأسبوعية
VAT rate (%)|نسبة ضريبة القيمة المضافة (%)
Applies to new contracts and invoices only.|تطبق على العقود والفواتير الجديدة فقط.
Ejari desk prefix|بادئة مكاتب إيجاري
Desks will look like|سيظهر رقم المكتب هكذا
Invoice number format|شكل رقم الفاتورة
Next number|الرقم التالي
Credit note number format|شكل رقم الإشعار الدائن
In a number format, {year} is the year and {number} is the running number.|في شكل الرقم، {year} هي السنة و{number} هو الرقم المتسلسل.
Add user|إضافة مستخدم
Role|الصلاحية
Blocked|موقوف
Demo logins only protect this browser. Do not use real passwords in this test version.|حسابات التجربة تعمل في هذا المتصفح فقط. لا تستخدم كلمات مرور حقيقية في هذه النسخة.
Edit user|تعديل المستخدم
Save user|حفظ المستخدم
User saved|تم حفظ المستخدم
At least 6 characters|6 أحرف على الأقل
Employee record|سجل الموظف
Not linked|غير مرتبط
Can sign in|يمكنه تسجيل الدخول
Language|اللغة
Share your test data|شارك بيانات التجربة
Everything you enter stays in this browser. To show a colleague what you did, export a file and let them import it. Importing replaces what is in their browser.|كل ما تدخله يبقى في هذا المتصفح. لعرضه على زميلك، صدّر ملفاً ودعه يستورده. الاستيراد يستبدل ما في متصفحه.
Export file saved to your downloads|تم حفظ ملف التصدير في التنزيلات
Export all data|تصدير كل البيانات
Import a file|استيراد ملف
Demo data|بيانات التجربة
Start again with fresh demo data. Dates are set around today, so alerts always have something to show.|ابدأ من جديد ببيانات تجريبية جديدة. تُضبط التواريخ حول اليوم حتى تظهر التنبيهات دائماً.
Reset demo data|إعادة ضبط بيانات التجربة
Reset demo data?|إعادة ضبط بيانات التجربة؟
Everything entered in this browser is erased and replaced with new demo data. Export first if you want to keep it. This cannot be undone.|سيُمسح كل ما أُدخل في هذا المتصفح ويُستبدل ببيانات تجريبية جديدة. صدّر البيانات أولاً إذا أردت الاحتفاظ بها. لا يمكن التراجع عن ذلك.
Demo data is fresh again|تم تجديد بيانات التجربة
Import this file?|استيراد هذا الملف؟
Everything in this browser is replaced with the data in the file. This cannot be undone.|سيُستبدل كل ما في هذا المتصفح ببيانات الملف. لا يمكن التراجع عن ذلك.
Import and replace|استيراد واستبدال
Data imported|تم استيراد البيانات
Demo data loaded on {date}|تم تحميل بيانات التجربة في {date}
Unit|الوحدة
Contract ends|نهاية العقد
Floor|الطابق
Size (sq ft)|المساحة (قدم مربع)
Capacity|السعة
Monthly price|السعر الشهري
Yearly price|السعر السنوي
Book|حجز
Rent out|تأجير
Edit {name}|تعديل {name}
Restore {name}|استعادة {name}
Unit restored|تمت استعادة الوحدة
Archive {name}|أرشفة {name}
{used} of {total} taken, {free} free|المشغول {used} من {total}، والمتاح {free}
Set total Ejari desks|ضبط عدد مكاتب إيجاري
New booking|حجز جديد
Add unit|إضافة وحدة
Search by unit or client|ابحث بالوحدة أو العميل
Archived|مؤرشفة
View|طريقة العرض
Board|لوحة
Table|جدول
No units to show|لا توجد وحدات للعرض
Change the search or the status filter to see more units.|غيّر البحث أو تصفية الحالة لرؤية وحدات أكثر.
Add your first unit to start renting it out.|أضف وحدتك الأولى لبدء تأجيرها.
The unit leaves all lists and occupancy figures. You can restore it later from the Archived filter.|تختفي الوحدة من القوائم ونسب الإشغال. يمكنك استعادتها لاحقاً من تصفية المؤرشفة.
Archive|أرشفة
Unit archived|تمت أرشفة الوحدة
Save unit|حفظ الوحدة
Unit saved|تم حفظ الوحدة
Unit code|رمز الوحدة
Capacity (people)|السعة (أشخاص)
Monthly price (AED)|السعر الشهري (درهم)
Yearly price (AED)|السعر السنوي (درهم)
Apply|تطبيق
{n} free desks added|تمت إضافة {n} مكتب متاح
{n} free desks removed|تم حذف {n} مكتب متاح
Total Ejari desks|إجمالي مكاتب إيجاري
{n} new free desks will be added.|ستتم إضافة {n} مكتب متاح جديد.
{n} free desks will be removed, starting from the highest number.|سيتم حذف {n} مكتب متاح بدءاً من أعلى رقم.
Now: {total} desks, {used} taken.|الآن: {total} مكتب، المشغول منها {used}.
Desk number prefix|بادئة رقم المكتب
Occupied desks are never removed.|لا تُحذف المكاتب المشغولة أبداً.
Meeting room bookings|حجوزات قاعات الاجتماعات
Today and later|اليوم وما بعده
Past|السابقة
No bookings|لا توجد حجوزات
Press New booking to reserve a room for a client.|اضغط على حجز جديد لحجز قاعة لعميل.
Time|الوقت
Room|القاعة
Cancel booking|إلغاء الحجز
Cancel this booking?|إلغاء هذا الحجز؟
The room becomes free again. If an invoice was issued and not paid, a credit note is created.|تصبح القاعة متاحة من جديد. إذا صدرت فاتورة ولم تُدفع يُنشأ إشعار دائن.
Save booking|حفظ الحجز
Booking saved|تم حفظ الحجز
Issue a tax invoice now|إصدار فاتورة ضريبية الآن
ends {date}|ينتهي {date}
Part paid|مدفوع جزئياً
Cheque in hand|مغطى بشيك
Due soon|مستحق قريباً
Upcoming|قادم
Cancelled|ملغى
Received|مستلمة
Clearing|قيد التحصيل
Reversed|معكوسة
Approved|تمت الموافقة
Rejected|مرفوض
Late, left early|تأخير وانصراف مبكر
Day off|عطلة
No record|لا يوجد سجل
{from} to {to} of {total}|{from} إلى {to} من {total}
Previous page|الصفحة السابقة
Next page|الصفحة التالية
DD/MM/YYYY|يوم/شهر/سنة
Open calendar|فتح التقويم
Remove {name}|إزالة {name}
Something went wrong. Nothing was saved. Try again.|حدث خطأ ولم يُحفظ شيء. حاول مرة أخرى.
Start again|البدء من جديد
This browser has demo data. Clear it to enter the center real data.|هذا المتصفح فيه بيانات تجريبية. امسحها لإدخال بيانات المركز الحقيقية.
This browser has the center own data. Demo data is invented data for training and testing.|هذا المتصفح فيه بيانات المركز. البيانات التجريبية بيانات غير حقيقية للتدريب والتجربة.
Clear all data|مسح كل البيانات
Load demo data|تحميل بيانات تجريبية
Clear all data?|مسح كل البيانات؟
All units, clients, contracts, invoices, payments and staff in this browser are erased. Logins and the center profile stay. Export first if you want to keep a copy. This cannot be undone.|ستُمسح كل الوحدات والعملاء والعقود والفواتير والمدفوعات والموظفين في هذا المتصفح. تبقى حسابات الدخول وبيانات المركز. صدّر نسخة أولاً إذا أردت الاحتفاظ بها. لا يمكن التراجع عن ذلك.
All data cleared. The system is empty.|تم مسح كل البيانات وأصبح النظام فارغاً.
Load demo data?|تحميل بيانات تجريبية؟
Everything entered in this browser is erased and replaced with invented demo data. Export first if you want to keep it. This cannot be undone.|سيُمسح كل ما أُدخل في هذا المتصفح ويُستبدل ببيانات تجريبية غير حقيقية. صدّر البيانات أولاً إذا أردت الاحتفاظ بها. لا يمكن التراجع عن ذلك.
Demo data loaded|تم تحميل البيانات التجريبية
Test version. Data is saved in this browser only. Export a copy from Settings to keep it safe.|نسخة تجريبية. البيانات محفوظة في هذا المتصفح فقط. صدّر نسخة من الإعدادات للاحتفاظ بها.
Choose an account to enter. The password for all of them is demo123.|اختر حساباً للدخول. كلمة المرور لجميعها demo123.
Printed on every tax invoice. 15 digits.|يُطبع على كل فاتورة ضريبية. 15 رقماً.
This contract was renewed. Delete the newer contract {number} first.|هذا العقد تم تجديده. احذف العقد الأحدث {number} أولاً.
This contract has payments. Cancel them first, then delete the contract. Receipts: {list}|على هذا العقد مدفوعات. ألغِها أولاً ثم احذف العقد. الإيصالات: {list}
Renewal {number} was deleted, this contract is current again|تم حذف التجديد {number} وعاد هذا العقد ساري
Contract {number} deleted|تم حذف العقد {number}
This payment is already cancelled.|هذه الدفعة ملغاة من قبل.
This payment came from a cheque. Mark the cheque as bounced instead.|هذه الدفعة من شيك. سجّل ارتجاع الشيك بدلاً من ذلك.
Receipt {number} cancelled|إلغاء الإيصال {number}
Payment {number} of AED {amount} cancelled: {reason}|تم إلغاء الدفعة {number} بقيمة {amount} درهم: {reason}
This client has payments. Cancel them first.|على هذا العميل مدفوعات. ألغِها أولاً.
Cancel payment|إلغاء الدفعة
Cancel receipt {number}?|إلغاء الإيصال {number}؟
Payment cancelled. The amount is owed again.|تم إلغاء الدفعة وأصبح المبلغ مستحقاً من جديد.
{amount} goes back to the client balance and is removed from the accounts. The receipt stays in the list marked Cancelled.|يعود مبلغ {amount} إلى رصيد العميل المستحق ويُحذف من الحسابات. يبقى الإيصال في القائمة بحالة ملغى.
For example: entered twice|مثال: تم إدخالها مرتين
Cancelled or bounced|ملغاة أو مرتجعة
Delete contract|حذف العقد
Delete contract {number}?|حذف العقد {number}؟
Use this only for a contract entered by mistake. The contract, its schedule, cheques and invoices are removed and the unit becomes free. If money was received, cancel those payments first. To end a real contract, use Terminate instead. This cannot be undone.|استخدم هذا فقط لعقد أُدخل بالخطأ. سيُحذف العقد وجدول دفعاته وشيكاته وفواتيره وتصبح الوحدة متاحة. إذا استُلمت مبالغ فألغِ الدفعات أولاً. لإنهاء عقد حقيقي استخدم زر الإنهاء. لا يمكن التراجع عن ذلك.
Contract deleted|تم حذف العقد
A newer version of the system is ready. Your data stays as it is.|نسخة أحدث من النظام جاهزة. بياناتك تبقى كما هي.
Update now|تحديث الآن
Version|النسخة
Contract {number} has payments {list}. Delete the payments first.|على العقد {number} مدفوعات {list}. احذف المدفوعات أولاً.
Unit {code} is used in contracts {list}. Delete those contracts first, or archive the unit to hide it.|الوحدة {code} مستخدمة في العقود {list}. احذف هذه العقود أولاً، أو أرشف الوحدة لإخفائها.
Unit {code} has meeting room bookings. Delete them first.|للوحدة {code} حجوزات. احذفها أولاً.
Unit {code} deleted|تم حذف الوحدة {code}
{name} has contracts {list}. Delete those contracts first.|لدى {name} عقود {list}. احذف هذه العقود أولاً.
{name} has invoices {list}. Delete those invoices first.|لدى {name} فواتير {list}. احذف هذه الفواتير أولاً.
{name} has meeting room bookings. Delete them first.|لدى {name} حجوزات قاعات. احذفها أولاً.
Client {name} deleted|تم حذف العميل {name}
This payment came from cheque {number}. Delete or bounce the cheque instead.|هذه الدفعة من الشيك {number}. احذف الشيك أو سجّل ارتجاعه بدلاً من ذلك.
Payment {number} of AED {amount} deleted|تم حذف الدفعة {number} بقيمة {amount} درهم
Cheque {number} is at the bank or cleared. Mark it bounced first if it did not pay.|الشيك {number} لدى البنك أو تم تحصيله. سجّل ارتجاعه أولاً إذا لم يُصرف.
Cheque {number} deleted|تم حذف الشيك {number}
Invoice {number} belongs to contract {contract}. Delete the contract, or issue a credit note.|الفاتورة {number} تابعة للعقد {contract}. احذف العقد أو أصدر إشعاراً دائناً.
Invoice {number} has payments {list}. Delete the payments first.|على الفاتورة {number} مدفوعات {list}. احذف المدفوعات أولاً.
Invoice {number} deleted|تم حذف الفاتورة {number}
This expense is a payroll run. Delete the payroll run in Staff, Payroll.|هذا المصروف من مسير الرواتب. احذف مسير الرواتب من الموظفين، الرواتب.
Payroll {month} deleted|تم حذف رواتب {month}
{name} was paid in payroll {list}. Delete those payroll runs first, or mark the employee as former staff.|صُرف راتب {name} في رواتب {list}. احذف هذه الرواتب أولاً أو سجّل الموظف كموظف سابق.
This advance was already deducted in payroll. Delete that payroll run first.|هذه السلفة خُصمت في الرواتب. احذف مسير الرواتب أولاً.
You cannot delete your own login.|لا يمكنك حذف حسابك.
Delete {name}?|حذف {name}؟
This cannot be undone.|لا يمكن التراجع عن ذلك.
Deleted|تم الحذف
The advance is removed from the accounts and will not be deducted.|تُحذف السلفة من الحسابات ولن تُخصم.
The booking and its unpaid invoice are removed. If the invoice is paid, delete the payment first.|يُحذف الحجز وفاتورته غير المدفوعة. إذا كانت الفاتورة مدفوعة فاحذف الدفعة أولاً.
The cheque is removed. If it was pending, the payment it covered is no longer covered.|يُحذف الشيك. إذا كان معلقاً فلن تعود الدفعة مغطاة به.
The client and their files are removed. Delete their contracts and invoices first.|يُحذف العميل وملفاته. احذف عقوده وفواتيره أولاً.
The employee, their attendance, leave, documents and advances are removed. If they were paid in payroll, mark them as former staff instead.|يُحذف الموظف وحضوره وإجازاته ووثائقه وسلفه. إذا صُرف له راتب فسجّله كموظف سابق بدلاً من ذلك.
The expense is removed from the accounts.|يُحذف المصروف من الحسابات.
The invoice and its credit notes are removed from the accounts.|تُحذف الفاتورة وإشعاراتها الدائنة من الحسابات.
The leave request is removed.|يُحذف طلب الإجازة.
The payment is removed from the accounts and the amount is owed again.|تُحذف الدفعة من الحسابات ويعود المبلغ مستحقاً.
The payslips and the salary expense of this month are removed. You can run the month again.|تُحذف قسائم الراتب ومصروف الرواتب لهذا الشهر، ويمكنك تشغيل الشهر من جديد.
The unit is removed. A unit used in contracts cannot be deleted: delete the contracts first, or archive it.|تُحذف الوحدة. لا يمكن حذف وحدة مستخدمة في عقود: احذف العقود أولاً أو أرشف الوحدة.
This day's check-in and check-out are removed.|يُحذف حضور وانصراف هذا اليوم.
This login is removed. The person can no longer sign in.|يُحذف هذا الحساب ولن يتمكن صاحبه من الدخول.
Use this for a contract entered by mistake. The contract, its schedule, cheques and invoices are removed and the unit becomes free. Delete its payments first. To end a real contract, use Terminate instead.|استخدم هذا لعقد أُدخل بالخطأ. يُحذف العقد وجدول دفعاته وشيكاته وفواتيره وتصبح الوحدة متاحة. احذف مدفوعاته أولاً. لإنهاء عقد حقيقي استخدم زر الإنهاء.
Months|عدد الأشهر
Passport expiry|انتهاء جواز السفر
Visa expiry|انتهاء التأشيرة
Emirates ID expiry|انتهاء الهوية الإماراتية
Labour card expiry|انتهاء بطاقة العمل
Only the first {n} rows are read. Split the file into smaller ones.|تُقرأ أول {n} صف فقط. قسّم الملف إلى ملفات أصغر.
The phone number {value} is not valid, so it was left empty.|رقم الهاتف {value} غير صحيح، لذلك تُرك فارغاً.
The date {value} was not understood, so it was left empty.|لم يُفهم التاريخ {value}، لذلك تُرك فارغاً.
The date {value} was not understood. Write it as DD/MM/YYYY.|لم يُفهم التاريخ {value}. اكتبه بالشكل يوم/شهر/سنة.
There is no start date, so it was set to {n} months before the end.|لا يوجد تاريخ بداية، لذلك حُسب قبل النهاية بـ {n} شهر.
There is no end date, so the contract was set to 12 months.|لا يوجد تاريخ نهاية، لذلك اعتُبر العقد لمدة 12 شهراً.
Meeting rooms are booked by the hour, not by contract.|قاعات الاجتماعات تُحجز بالساعة وليس بعقد.
There is no rent, so the unit price was used.|لا توجد قيمة إيجار، لذلك استُخدم سعر الوحدة.
There is no unit number, so unit {code} was used.|لا يوجد رقم وحدة، لذلك استُخدمت الوحدة {code}.
The paid amount is more than the contract total, so only AED {amount} was recorded.|المبلغ المدفوع أكبر من إجمالي العقد، لذلك سُجل {amount} درهم فقط.
The client {name} is not in the system. Add the client or the contract first.|العميل {name} غير موجود في النظام. أضف العميل أو العقد أولاً.
The IBAN is not valid, so it was left empty.|رقم الآيبان غير صحيح، لذلك تُرك فارغاً.
Ejari|إيجاري
Guide|دليل
Sheet|الورقة
Column|العمود
Must be filled|يجب تعبئته
Example|مثال
Yes|نعم
Excel|إكسل
Import from Excel|استيراد من إكسل
Start with your own data|ابدأ ببياناتك
The system is empty. Upload your Excel list of clients and contracts, or add the desks by hand.|النظام فارغ. ارفع ملف الإكسل الذي فيه العملاء والعقود، أو أضف المكاتب يدوياً.
Add by hand|إضافة يدوية
This file type cannot be read. Open it in Excel, choose Save as, pick Excel Workbook, then upload the new file.|لا يمكن قراءة هذا النوع من الملفات. افتحه في إكسل، واختر حفظ باسم، ثم مصنف إكسل، وارفع الملف الجديد.
The file is empty.|الملف فارغ.
The file could not be opened. Check that it is an Excel file and that it has no password.|تعذر فتح الملف. تأكد أنه ملف إكسل وأنه غير محمي بكلمة مرور.
The Excel file is in your downloads|ملف الإكسل موجود في التنزيلات
Bring your lists in from Excel, or take everything out to Excel.|أدخل قوائمك من إكسل، أو أخرج كل البيانات إلى إكسل.
The import was undone|تم التراجع عن الاستيراد
Upload your own file as it is, in Arabic or English. One sheet with clients, desks and contracts together is fine. You will see what was understood before anything is saved.|ارفع ملفك كما هو، بالعربية أو الإنجليزية. لا مشكلة إن كانت ورقة واحدة تجمع العملاء والمكاتب والعقود. سترى ما تم فهمه قبل حفظ أي شيء.
One moment|لحظة واحدة
Choose an Excel file|اختر ملف إكسل
Download an empty template|تنزيل نموذج فارغ
File|الملف
Check before saving|راجع قبل الحفظ
The rent in my file already includes VAT|الإيجار في ملفي شامل الضريبة
Tick this if the amounts are what the client pays in total.|ضع علامة إذا كانت المبالغ هي ما يدفعه العميل إجمالاً.
Choose what each sheet contains, above.|اختر محتوى كل ورقة بالأعلى.
Add {n} records to the system|إضافة {n} سجل إلى النظام
Everything in this file is already in the system.|كل ما في هذا الملف موجود في النظام.
Nothing can be added yet. Check the columns above.|لا يمكن إضافة شيء بعد. راجع الأعمدة بالأعلى.
Export to Excel|تصدير إلى إكسل
One file with a sheet for each list: units, clients, contracts, payments, expenses, staff, invoices, cheques, attendance and leave. Someone else can upload it on this same page on their own device.|ملف واحد فيه ورقة لكل قائمة: الوحدات والعملاء والعقود والمدفوعات والمصروفات والموظفون والفواتير والشيكات والحضور والإجازات. يمكن لشخص آخر رفعه من هذه الصفحة على جهازه.
Download everything as Excel|تنزيل كل البيانات في ملف إكسل
To move an exact copy with files, invoice numbers and history, use Export all data in Settings, Language and data.|لنقل نسخة مطابقة تشمل الملفات وأرقام الفواتير والسجل، استخدم تصدير كل البيانات من الإعدادات، اللغة والبيانات.
This sheet contains|محتوى هذه الورقة
Ignore this sheet|تجاهل هذه الورقة
This sheet will not be imported. If it has useful data, choose what it contains.|لن تُستورد هذه الورقة. إذا كانت فيها بيانات مفيدة فاختر محتواها.
{n} rows, {m} columns understood|عدد الصفوف: {n}، الأعمدة المفهومة: {m}
Choose the column for|اختر العمود الخاص بـ
Check or change the columns|مراجعة الأعمدة أو تغييرها
Not in the file|غير موجود في الملف
For example|مثال
Already in the system|موجود في النظام
Rows with a problem|صفوف فيها مشكلة
Row in Excel|الصف في إكسل
What is wrong|المشكلة
Your data is in the system|بياناتك أصبحت في النظام
Undo this import|التراجع عن هذا الاستيراد
These rows have a problem and will not be added|هذه الصفوف فيها مشكلة ولن تُضاف
Good to know|ملاحظات
These rows were not added. Fix them in Excel and upload the file again: the rest will not be added twice.|لم تُضف هذه الصفوف. صححها في إكسل وارفع الملف مرة أخرى، ولن يتكرر الباقي.
Not entered|لم تُكتب
This contract came from a list without amounts. Enter the rent to track its payments and invoices.|هذا العقد جاء من قائمة بدون مبالغ. اكتب الإيجار لمتابعة دفعاته وفواتيره.
Enter the rent|كتابة الإيجار
Enter the rent to create the payment schedule.|اكتب الإيجار لإنشاء جدول الدفعات.
Payments that have already fallen due will show as overdue until you record them.|الدفعات التي حل موعدها ستظهر متأخرة حتى تسجلها.
The rent of this contract is already set.|إيجار هذا العقد مكتوب من قبل.
Rent set to AED {amount}|تم تحديد الإيجار بقيمة {amount} درهم
There is no rent in the file. Enter it later on the contract page.|لا توجد قيمة إيجار في الملف. اكتبها لاحقاً في صفحة العقد.
This link does not open|هذا الرابط لا يفتح
Check that the whole link was copied and that the internet is working, then try again.|تأكد أن الرابط منسوخ كاملاً وأن الإنترنت يعمل، ثم حاول مرة أخرى.
This device already has data|هذا الجهاز عليه بيانات
It has {n} clients and {m} contracts. The link has {x} clients and {y} contracts. Which one do you want to use?|عليه عدد عملاء {n} وعدد عقود {m}. الرابط فيه عدد عملاء {x} وعدد عقود {y}. أيهما تريد استخدامه؟
Use the data in the link|استخدام بيانات الرابط
Keep what is on this device|الاحتفاظ بما على هذا الجهاز
Using the link replaces what is on this device. This cannot be undone.|استخدام الرابط يستبدل ما على هذا الجهاز. لا يمكن التراجع عن ذلك.
Opening the center data|جاري فتح بيانات المركز
`;
export const AR: Record<string, string> = Object.fromEntries(TEXT.trim().split('\n').map((l) => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)]; }));
