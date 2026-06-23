import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, numbers
from openpyxl.utils import get_column_letter
from datetime import datetime, timedelta
import calendar

# إنشاء ملف Excel جديد
wb = openpyxl.Workbook()

# الألوان
DARK_BLUE = "FF1F4E78"
LIGHT_BLUE = "D6E4F0"
GREEN = "FF70AD47"
LIGHT_GREEN = "E2EFDA"
YELLOW = "FFC000"
LIGHT_YELLOW = "FFF2CC"
RED = "FFC00000"
LIGHT_RED = "FCE4EC"
ORANGE = "FFED7D31"
LIGHT_ORANGE = "FBE5D6"
PURPLE = "FF7030A0"
LIGHT_PURPLE = "E4D7F5"
CYAN = "FF00B0F0"
LIGHT_CYAN = "DAEEF3"
PINK = "FFFF00FF"
LIGHT_PINK = "FCE4EC"
GRAY = "A6A6A6"
LIGHT_GRAY = "F2F2F2"

# الخطوط
title_font = Font(name='Arial', size=16, bold=True, color=DARK_BLUE)
header_font = Font(name='Arial', size=11, bold=True, color='FFFFFFFF')
normal_font = Font(name='Arial', size=10)
bold_font = Font(name='Arial', size=10, bold=True)

# الحدود
thin_border = Border(
    left=Side(style='thin'),
    right=Side(style='thin'),
    top=Side(style='thin'),
    bottom=Side(style='thin')
)

# المحاذاة
center_align = Alignment(horizontal='center', vertical='center', wrap_text=True)
right_align = Alignment(horizontal='right', vertical='center')

# ==================== صفحة الإعدادات ====================
ws_settings = wb.active
ws_settings.title = "الإعدادات"
ws_settings.sheet_properties.rightToLeft = True

ws_settings['A1'] = "نظام إجازات قسم المساحة - الإعدادات"
ws_settings['A1'].font = title_font
ws_settings.merge_cells('A1:F1')

# قائمة الموظفين
ws_settings['A3'] = "الموظفين"
ws_settings['A3'].font = header_font
ws_settings['A3'].fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')

employees = [
    ("عمرو أمين", "مساح", "عادي"),
    ("احمد يعقوب", "مساح", "عادي"),
    ("احمد سلامة", "مساح", "عادي"),
    ("يوسف الشندويلي", "مساح", "عادي"),
    ("محمد ابو سعدة", "مساح", "عادي"),
    ("رمضان عصام", "مساح", "عادي"),
    ("عبدالرحمن ششتاوي", "مساح", "عادي"),
    ("محمد حسن", "مساح", "عادي"),
    ("محمد الشناوي", "مساح", "عادي"),
    ("حسين السيد", "مساعد مساح", "عادي"),
    ("اسماعيل جميل", "مساعد مساح", "عادي"),
    ("احمد مصطفى", "مساعد مساح", "عادي"),
    ("مصطفى نصار", "مساعد مساح", "عادي"),
    ("بسام محمد", "مساعد مساح", "عادي"),
    ("اسماعيل شحاتة", "مساعد مساح", "عادي"),
    ("محمد رضا", "مساعد مساح", "عادي"),
    ("احمد اسماعيل", "مساعد مساح", "عادي"),
    ("محمود رسلان", "مساعد مساح", "عادي"),
    ("مؤمن عبدة", "مساعد مساح", "عادي"),
]

headers_employees = ["#", "الاسم", "الوظيفة", "النظام"]
for col, header in enumerate(headers_employees, 1):
    cell = ws_settings.cell(row=4, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row, emp in enumerate(employees, 5):
    ws_settings.cell(row=row, column=1).value = row - 4
    ws_settings.cell(row=row, column=2).value = emp[0]
    ws_settings.cell(row=row, column=3).value = emp[1]
    ws_settings.cell(row=row, column=4).value = emp[2]
    for col in range(1, 5):
        cell = ws_settings.cell(row=row, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

# قواعد الإجازات
ws_settings['A26'] = "قواعد نظام الإجازات العادي (المتدرج)"
ws_settings['A26'].font = header_font
ws_settings['A26'].fill = PatternFill(start_color=GREEN, end_color=GREEN, fill_type='solid')

rules = [
    ("المرحلة 1", "أول 12 يوم", "3 أيام إجازة"),
    ("المرحلة 2", "من 13-18 يوم", "كل 4.5 يوم = 1 إجازة"),
    ("المرحلة 3", "من 19-25 يوم", "كل 5 أيام = 1 إجازة"),
    ("المرحلة 4", "من 26+ يوم", "كل 5 أيام = 1 إجازة"),
]

for col, header in enumerate(["المرحلة", "الأيام", "القاعدة"], 1):
    cell = ws_settings.cell(row=27, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=GREEN, end_color=GREEN, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row, rule in enumerate(rules, 28):
    for col, value in enumerate(rule, 1):
        cell = ws_settings.cell(row=row, column=col)
        cell.value = value
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

# ضبط عرض الأعمدة
ws_settings.column_dimensions['A'].width = 5
ws_settings.column_dimensions['B'].width = 25
ws_settings.column_dimensions['C'].width = 20
ws_settings.column_dimensions['D'].width = 30
ws_settings.column_dimensions['E'].width = 20

# ==================== صفحة شيت الحضور ====================
ws_attendance = wb.create_sheet("شيت الحضور")
ws_attendance.sheet_properties.rightToLeft = True

# عنوان الشهر
ws_attendance['A1'] = "شيت الحضور والغياب اليومي"
ws_attendance['A1'].font = title_font
ws_attendance.merge_cells('A1:U1')

# اختيار الشهر
ws_attendance['A2'] = "الشهر:"
ws_attendance['A2'].font = bold_font
ws_attendance['B2'] = datetime.now().strftime("%Y-%m")
ws_attendance['B2'].font = normal_font

# رؤوس الأيام
days_in_month = calendar.monthrange(datetime.now().year, datetime.now().month)[1]
day_names = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

# رأس الجدول
ws_attendance['A4'] = "الموظف"
ws_attendance['A4'].font = header_font
ws_attendance['A4'].fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_attendance['A4'].alignment = center_align
ws_attendance['A4'].border = thin_border

for day in range(1, days_in_month + 1):
    col = day + 1
    date = datetime(datetime.now().year, datetime.now().month, day)
    day_name = day_names[date.weekday()]
    
    cell = ws_attendance.cell(row=3, column=col)
    cell.value = f"{day}\n{day_name}"
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border
    
    cell = ws_attendance.cell(row=4, column=col)
    cell.value = day
    cell.font = bold_font
    cell.alignment = center_align
    cell.border = thin_border
    
    # تلوين الجمعة
    if day_name == "الجمعة":
        cell.fill = PatternFill(start_color=RED, end_color=RED, fill_type='solid')
        cell.font = Font(name='Arial', size=10, bold=True, color='FFFFFFFF')

# عمود الإجمالي
total_col = days_in_month + 2
ws_attendance.cell(row=3, column=total_col).value = "الإجمالي"
ws_attendance.cell(row=3, column=total_col).font = header_font
ws_attendance.cell(row=3, column=total_col).fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_attendance.cell(row=3, column=total_col).alignment = center_align
ws_attendance.cell(row=3, column=total_col).border = thin_border

ws_attendance.cell(row=4, column=total_col).value = "ح/غ/إ"
ws_attendance.cell(row=4, column=total_col).font = bold_font
ws_attendance.cell(row=4, column=total_col).alignment = center_align
ws_attendance.cell(row=4, column=total_col).border = thin_border

# بيانات الموظفين
for row_idx, emp in enumerate(employees, 5):
    ws_attendance.cell(row=row_idx, column=1).value = emp[0]
    ws_attendance.cell(row=row_idx, column=1).font = bold_font
    ws_attendance.cell(row=row_idx, column=1).alignment = right_align
    ws_attendance.cell(row=row_idx, column=1).border = thin_border
    
    # خلايا الحضور (dropdown)
    for day in range(1, days_in_month + 1):
        col = day + 1
        cell = ws_attendance.cell(row=row_idx, column=col)
        cell.value = "-"
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border
        
        # تلوين الجمعة
        date = datetime(datetime.now().year, datetime.now().month, day)
        if day_names[date.weekday()] == "الجمعة":
            cell.fill = PatternFill(start_color=LIGHT_RED, end_color=LIGHT_RED, fill_type='solid')
    
    # عمود الإجمالي - صيغة
    total_cell = ws_attendance.cell(row=row_idx, column=total_col)
    total_cell.value = f'=COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"ح")&"/"&COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"غ")&"/"&COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"إ")'
    total_cell.font = bold_font
    total_cell.alignment = center_align
    total_cell.border = thin_border

# قائمة التحقق من صحة البيانات (Dropdown)
from openpyxl.worksheet.datavalidation import DataValidation

dv = DataValidation(type="list", formula1='"حاضر,سهر,عارضة حضور,عارضة إجازة,مرضي,رسمية,سنوية,غياب,بدون مرتب,اعتيادية,بدل سهرة,-"', allow_blank=True)
dv.error = "يرجى اختيار حالة صحيحة"
dv.errorTitle = "خطأ في الإدخال"

for row_idx in range(5, 5 + len(employees)):
    for col in range(2, days_in_month + 2):
        dv.add(ws_attendance.cell(row=row_idx, column=col))

ws_attendance.add_data_validation(dv)

# تلوين الحالات
color_map = {
    "حاضر": LIGHT_GREEN,
    "سهر": LIGHT_PURPLE,
    "عارضة حضور": LIGHT_YELLOW,
    "عارضة إجازة": YELLOW,
    "مرضي": LIGHT_RED,
    "رسمية": LIGHT_CYAN,
    "سنوية": LIGHT_PINK,
    "غياب": LIGHT_GRAY,
    "بدون مرتب": LIGHT_ORANGE,
    "اعتيادية": LIGHT_BLUE,
    "بدل سهرة": "E0D4F5"
}

# ضبط عرض الأعمدة
ws_attendance.column_dimensions['A'].width = 20
for col in range(2, days_in_month + 2):
    ws_attendance.column_dimensions[get_column_letter(col)].width = 8
ws_attendance.column_dimensions[get_column_letter(total_col)].width = 15

# ==================== صفحة التراكر ====================
ws_tracker = wb.create_sheet("التراكر")
ws_tracker.sheet_properties.rightToLeft = True

ws_tracker['A1'] = "رصيد الإجازات - التراكر"
ws_tracker['A1'].font = title_font
ws_tracker.merge_cells('A1:L1')

headers_tracker = [
    "الموظف", "الوظيفة", "إجمالي الحضور", "الدورات المكتملة",
    "إجازات مستحقة", "إجازات مأخوذة", "رصيد الإجازات",
    "أيام السهر", "رصيد بدل السهرة", "عارضة حضور",
    "عارضة إجازة", "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب"
]

for col, header in enumerate(headers_tracker, 1):
    cell = ws_tracker.cell(row=3, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row_idx, emp in enumerate(employees, 4):
    ws_tracker.cell(row=row_idx, column=1).value = emp[0]
    ws_tracker.cell(row=row_idx, column=2).value = emp[1]
    
    # صيغ الحسابات التلقائية
    # إجمالي الحضور (من شيت الحضور)
    attendance_sheet = "شيت الحضور"
    count_present = f'=COUNTIF(\'{attendance_sheet}\'!B{row_idx+1}:{get_column_letter(days_in_month+1)}{row_idx+1},"حاضر")'
    ws_tracker.cell(row=row_idx, column=3).value = count_present
    
    # إجازات مستحقة (حسب القواعد المتدرجة)
    earned_formula = f'''=IF(C{row_idx}>=26,3+INT((C{row_idx}-12)/5),IF(C{row_idx}>=19,3+INT((C{row_idx}-12)/4.5),IF(C{row_idx}>=13,3,IF(C{row_idx}>=12,3,0))))'''
    ws_tracker.cell(row=row_idx, column=5).value = earned_formula
    
    for col in range(1, 17):
        cell = ws_tracker.cell(row=row_idx, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

# ضبط عرض الأعمدة
for col in range(1, 17):
    ws_tracker.column_dimensions[get_column_letter(col)].width = 15

# ==================== صفحة الإجازات النظامية ====================
ws_vacations = wb.create_sheet("الإجازات النظامية")
ws_vacations.sheet_properties.rightToLeft = True

ws_vacations['A1'] = "جدول الإجازات النظامية"
ws_vacations['A1'].font = title_font
ws_vacations.merge_cells('A1:I1')

headers_vacations = [
    "#", "الموظف", "أيام العمل", "أيام الإجازة",
    "بداية العمل", "نهاية العمل", "بداية الإجازة",
    "نهاية الإجازة", "الحالة", "ملاحظات"
]

for col, header in enumerate(headers_vacations, 1):
    cell = ws_vacations.cell(row=3, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

# إضافة 20 صف فارغ
for row in range(4, 24):
    ws_tracker.cell(row=row, column=1).value = row - 3
    for col in range(1, 11):
        cell = ws_vacations.cell(row=row, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

# ضبط عرض الأعمدة
widths = [5, 20, 12, 12, 12, 12, 12, 12, 12, 25]
for col, width in enumerate(widths, 1):
    ws_vacations.column_dimensions[get_column_letter(col)].width = width

# ==================== صفحة التقارير ====================
ws_reports = wb.create_sheet("التقارير")
ws_reports.sheet_properties.rightToLeft = True

ws_reports['A1'] = "التقرير الشامل"
ws_reports['A1'].font = title_font
ws_reports.merge_cells('A1:P1')

headers_reports = [
    "الموظف", "إجمالي الحضور", "سهر", "عارضة حضور", "عارضة إجازة",
    "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب", "اعتيادية",
    "بدل سهرة", "إجازات مستحقة", "إجازات مأخوذة", "رصيد الإجازات"
]

for col, header in enumerate(headers_reports, 1):
    cell = ws_reports.cell(row=3, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row_idx, emp in enumerate(employees, 4):
    ws_reports.cell(row=row_idx, column=1).value = emp[0]
    for col in range(1, 16):
        cell = ws_reports.cell(row=row_idx, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

# ضبط عرض الأعمدة
for col in range(1, 16):
    ws_reports.column_dimensions[get_column_letter(col)].width = 15

# ==================== حفظ الملف ====================
filename = "نظام_إجازات_قسم_المساحة.xlsx"
wb.save(filename)
print(f"✅ تم إنشاء الملف: {filename}")
print("📊 الملف يحتوي على:")
print("  - صفحة الإعدادات (الموظفين والقواعد)")
print("  - شيت الحضور اليومي")
print("  - التراكر (حساب الإجازات تلقائياً)")
print("  - الإجازات النظامية")
print("  - التقارير الشاملة")
