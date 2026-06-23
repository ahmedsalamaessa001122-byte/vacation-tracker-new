import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, numbers
from openpyxl.utils import get_column_letter
from openpyxl.formatting.rule import CellIsRule
from datetime import datetime, timedelta
import calendar

wb = openpyxl.Workbook()

# الألوان
DARK_BLUE = "FF1F4E78"
LIGHT_BLUE = "FFD6E4F0"
GREEN = "FF70AD47"
LIGHT_GREEN = "FFE2EFDA"
YELLOW = "FFFFC000"
LIGHT_YELLOW = "FFFFF2CC"
RED = "FFC00000"
LIGHT_RED = "FFFCE4EC"
ORANGE = "FFED7D31"
LIGHT_ORANGE = "FFFBE5D6"
PURPLE = "FF7030A0"
LIGHT_PURPLE = "FFE4D7F5"
CYAN = "FF00B0F0"
LIGHT_CYAN = "FFDAEEF3"
PINK = "FFFF00FF"
LIGHT_PINK = "FFFCE4EC"
GRAY = "FFA6A6A6"
LIGHT_GRAY = "FFF2F2F2"
WHITE = "FFFFFFFF"

title_font = Font(name='Arial', size=16, bold=True, color=DARK_BLUE)
header_font = Font(name='Arial', size=11, bold=True, color=WHITE)
normal_font = Font(name='Arial', size=10)
bold_font = Font(name='Arial', size=10, bold=True)

thin_border = Border(
    left=Side(style='thin'),
    right=Side(style='thin'),
    top=Side(style='thin'),
    bottom=Side(style='thin')
)

center_align = Alignment(horizontal='center', vertical='center', wrap_text=True)
right_align = Alignment(horizontal='right', vertical='center')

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

ATTENDANCE_TYPES = ["حاضر", "سهر", "عارضة حضور", "عارضة إجازة", "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب", "اعتيادية", "بدل سهرة", "-"]

# ==================== 1. صفحة الإعدادات ====================
ws_settings = wb.active
ws_settings.title = "الإعدادات"
ws_settings.sheet_properties.rightToLeft = True

ws_settings['A1'] = "نظام إجازات قسم المساحة - الإعدادات"
ws_settings['A1'].font = title_font
ws_settings.merge_cells('A1:D1')

ws_settings['A3'] = "الموظفين"
ws_settings['A3'].font = header_font
ws_settings['A3'].fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_settings.merge_cells('A3:D3')

for col, header in enumerate(["#", "الاسم", "الوظيفة", "النظام"], 1):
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
ws_settings.merge_cells('A26:C26')

for col, header in enumerate(["المرحلة", "الأيام", "القاعدة"], 1):
    cell = ws_settings.cell(row=27, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=GREEN, end_color=GREEN, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

rules = [
    ("المرحلة 1", "أول 12 يوم", "3 أيام إجازة"),
    ("المرحلة 2", "من 13-18 يوم", "كل 4.5 يوم = 1 إجازة"),
    ("المرحلة 3", "من 19-25 يوم", "كل 5 أيام = 1 إجازة"),
    ("المرحلة 4", "من 26+ يوم", "كل 5 أيام = 1 إجازة"),
]

for row, rule in enumerate(rules, 28):
    for col, value in enumerate(rule, 1):
        cell = ws_settings.cell(row=row, column=col)
        cell.value = value
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

# قواعد خاصة
ws_settings['A34'] = "قواعد خاصة"
ws_settings['A34'].font = header_font
ws_settings['A34'].fill = PatternFill(start_color=PURPLE, end_color=PURPLE, fill_type='solid')
ws_settings.merge_cells('A34:C34')

special_rules = [
    ("الغياب", "كل يوم غياب يخصم 2 يوم من الحضور"),
    ("السهر", "يضيف يوم حضور + يوم بدل سهرة"),
    ("بدل سهرة", "يخصم من رصيد بدل السهرة"),
    ("عارضة حضور", "تُحسب كحضور"),
    ("عارضة إجازة", "تُحسب كإجازة مأخوذة"),
]

for col, header in enumerate(["النوع", "القاعدة"], 1):
    cell = ws_settings.cell(row=35, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=PURPLE, end_color=PURPLE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row, rule in enumerate(special_rules, 36):
    for col, value in enumerate(rule, 1):
        cell = ws_settings.cell(row=row, column=col)
        cell.value = value
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

ws_settings.column_dimensions['A'].width = 15
ws_settings.column_dimensions['B'].width = 25
ws_settings.column_dimensions['C'].width = 30
ws_settings.column_dimensions['D'].width = 15

# ==================== 2. شيت الحضور ====================
ws_attendance = wb.create_sheet("شيت الحضور")
ws_attendance.sheet_properties.rightToLeft = True

ws_attendance['A1'] = "شيت الحضور والغياب اليومي"
ws_attendance['A1'].font = title_font
ws_attendance.merge_cells('A1:AF1')

days_in_month = 30
day_names = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

ws_attendance['A3'] = "الموظف"
ws_attendance['A3'].font = header_font
ws_attendance['A3'].fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_attendance['A3'].alignment = center_align
ws_attendance['A3'].border = thin_border

for day in range(1, days_in_month + 1):
    col = day + 1
    date = datetime(2026, 6, day)
    day_name = day_names[date.weekday()]
    
    cell = ws_attendance.cell(row=2, column=col)
    cell.value = f"{day}\n{day_name}"
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border
    
    cell = ws_attendance.cell(row=3, column=col)
    cell.value = day
    cell.font = bold_font
    cell.alignment = center_align
    cell.border = thin_border
    
    if day_name == "الجمعة":
        cell.fill = PatternFill(start_color=RED, end_color=RED, fill_type='solid')
        cell.font = Font(name='Arial', size=10, bold=True, color=WHITE)

total_col = days_in_month + 2
ws_attendance.cell(row=2, column=total_col).value = "الإجمالي"
ws_attendance.cell(row=2, column=total_col).font = header_font
ws_attendance.cell(row=2, column=total_col).fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_attendance.cell(row=2, column=total_col).alignment = center_align
ws_attendance.cell(row=2, column=total_col).border = thin_border

ws_attendance.cell(row=3, column=total_col).value = "ح/غ/إ"
ws_attendance.cell(row=3, column=total_col).font = bold_font
ws_attendance.cell(row=3, column=total_col).alignment = center_align
ws_attendance.cell(row=3, column=total_col).border = thin_border

for row_idx, emp in enumerate(employees, 4):
    ws_attendance.cell(row=row_idx, column=1).value = emp[0]
    ws_attendance.cell(row=row_idx, column=1).font = bold_font
    ws_attendance.cell(row=row_idx, column=1).alignment = right_align
    ws_attendance.cell(row=row_idx, column=1).border = thin_border
    
    for day in range(1, days_in_month + 1):
        col = day + 1
        cell = ws_attendance.cell(row=row_idx, column=col)
        cell.value = "-"
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border
        
        date = datetime(2026, 6, day)
        if day_names[date.weekday()] == "الجمعة":
            cell.fill = PatternFill(start_color=LIGHT_RED, end_color=LIGHT_RED, fill_type='solid')
    
    total_cell = ws_attendance.cell(row=row_idx, column=total_col)
    total_cell.value = f'=COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"حاضر")&"/"&COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"غياب")&"/"&COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"عارضة إجازة")'
    total_cell.font = bold_font
    total_cell.alignment = center_align
    total_cell.border = thin_border

from openpyxl.worksheet.datavalidation import DataValidation
dv = DataValidation(type="list", formula1='"حاضر,سهر,عارضة حضور,عارضة إجازة,مرضي,رسمية,سنوية,غياب,بدون مرتب,اعتيادية,بدل سهرة,-"', allow_blank=True)
for row_idx in range(4, 4 + len(employees)):
    for col in range(2, days_in_month + 2):
        dv.add(ws_attendance.cell(row=row_idx, column=col))
ws_attendance.add_data_validation(dv)

ws_attendance.column_dimensions['A'].width = 20
for col in range(2, days_in_month + 2):
    ws_attendance.column_dimensions[get_column_letter(col)].width = 8
ws_attendance.column_dimensions[get_column_letter(total_col)].width = 15

# ==================== 3. التراكر (معادلات مترابطة) ====================
ws_tracker = wb.create_sheet("التراكر")
ws_tracker.sheet_properties.rightToLeft = True

ws_tracker['A1'] = "رصيد الإجازات - التراكر"
ws_tracker['A1'].font = title_font
ws_tracker.merge_cells('A1:R1')

headers_tracker = [
    "الموظف", "الوظيفة", "إجمالي الحضور", "أيام الغياب",
    "الحضور المحسوب (بعد خصم الغياب)", "الدورات المكتملة",
    "إجازات مستحقة", "إجازات مأخوذة", "رصيد الإجازات",
    "أيام السهر", "رصيد بدل السهرة", "عارضة حضور",
    "عارضة إجازة", "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب", "بدل سهرة", "اعتيادية"
]

for col, header in enumerate(headers_tracker, 1):
    cell = ws_tracker.cell(row=3, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

attendance_sheet = "شيت الحضور"

for row_idx, emp in enumerate(employees, 4):
    emp_row = row_idx  # نفس رقم الصف في شيت الحضور
    
    ws_tracker.cell(row=row_idx, column=1).value = emp[0]
    ws_tracker.cell(row=row_idx, column=2).value = emp[1]
    
    # إجمالي الحضور (من شيت الحضور)
    ws_tracker.cell(row=row_idx, column=3).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"حاضر")'
    
    # أيام الغياب
    ws_tracker.cell(row=row_idx, column=4).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"غياب")'
    
    # الحضور المحسوب (حاضر - غياب*2)
    ws_tracker.cell(row=row_idx, column=5).value = f'=MAX(0,C{row_idx}-D{row_idx}*2)'
    
    # الدورات المكتملة (كل 12 يوم دورة)
    ws_tracker.cell(row=row_idx, column=6).value = f'=INT(E{row_idx}/12)'
    
    # إجازات مستحقة (معادلة متدرجة)
    ws_tracker.cell(row=row_idx, column=7).value = f'=IF(E{row_idx}>=26,3+INT((E{row_idx}-12)/5),IF(E{row_idx}>=19,3+INT((E{row_idx}-12)/4.5),IF(E{row_idx}>=13,3,IF(E{row_idx}>=12,3,0))))'
    
    # إجازات مأخوذة (من شيت الحضور)
    ws_tracker.cell(row=row_idx, column=8).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"عارضة إجازة")+COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"اعتيادية")'
    
    # رصيد الإجازات
    ws_tracker.cell(row=row_idx, column=9).value = f'=MAX(0,G{row_idx}-H{row_idx})'
    
    # أيام السهر
    ws_tracker.cell(row=row_idx, column=10).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"سهر")'
    
    # رصيد بدل السهرة (سهر - بدل سهرة)
    ws_tracker.cell(row=row_idx, column=11).value = f'=MAX(0,J{row_idx}-COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"بدل سهرة"))'
    
    # عارضة حضور
    ws_tracker.cell(row=row_idx, column=12).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"عارضة حضور")'
    
    # عارضة إجازة
    ws_tracker.cell(row=row_idx, column=13).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"عارضة إجازة")'
    
    # مرضي
    ws_tracker.cell(row=row_idx, column=14).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"مرضي")'
    
    # رسمية
    ws_tracker.cell(row=row_idx, column=15).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"رسمية")'
    
    # سنوية
    ws_tracker.cell(row=row_idx, column=16).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"سنوية")'
    
    # غياب
    ws_tracker.cell(row=row_idx, column=17).value = f'=D{row_idx}'
    
    # بدون مرتب
    ws_tracker.cell(row=row_idx, column=18).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"بدون مرتب")'
    
    # بدل سهرة
    ws_tracker.cell(row=row_idx, column=19).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"بدل سهرة")'
    
    # اعتيادية
    ws_tracker.cell(row=row_idx, column=20).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"اعتيادية")'
    
    for col in range(1, 21):
        cell = ws_tracker.cell(row=row_idx, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

for col in range(1, 21):
    ws_tracker.column_dimensions[get_column_letter(col)].width = 18

# ==================== 4. الإجازات النظامية ====================
ws_vacations = wb.create_sheet("الإجازات النظامية")
ws_vacations.sheet_properties.rightToLeft = True

ws_vacations['A1'] = "جدول الإجازات النظامية"
ws_vacations['A1'].font = title_font
ws_vacations.merge_cells('A1:J1')

headers_vacations = ["#", "الموظف", "أيام العمل", "أيام الإجازة", "بداية العمل", "نهاية العمل", "بداية الإجازة", "نهاية الإجازة", "الحالة", "ملاحظات"]

for col, header in enumerate(headers_vacations, 1):
    cell = ws_vacations.cell(row=3, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row in range(4, 24):
    ws_vacations.cell(row=row, column=1).value = row - 3
    for col in range(1, 11):
        cell = ws_vacations.cell(row=row, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

widths = [5, 20, 12, 12, 12, 12, 12, 12, 12, 25]
for col, width in enumerate(widths, 1):
    ws_vacations.column_dimensions[get_column_letter(col)].width = width

# ==================== 5. التقارير ====================
ws_reports = wb.create_sheet("التقارير")
ws_reports.sheet_properties.rightToLeft = True

ws_reports['A1'] = "التقرير الشامل"
ws_reports['A1'].font = title_font
ws_reports.merge_cells('A1:P1')

headers_reports = ["الموظف", "إجمالي الحضور", "سهر", "عارضة حضور", "عارضة إجازة", "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب", "اعتيادية", "بدل سهرة", "إجازات مستحقة", "إجازات مأخوذة", "رصيد الإجازات", "رصيد بدل السهرة"]

for col, header in enumerate(headers_reports, 1):
    cell = ws_reports.cell(row=3, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

for row_idx, emp in enumerate(employees, 4):
    tracker_row = row_idx
    
    ws_reports.cell(row=row_idx, column=1).value = emp[0]
    ws_reports.cell(row=row_idx, column=2).value = f'=التراكر!C{tracker_row}'
    ws_reports.cell(row=row_idx, column=3).value = f'=التراكر!J{tracker_row}'
    ws_reports.cell(row=row_idx, column=4).value = f'=التراكر!L{tracker_row}'
    ws_reports.cell(row=row_idx, column=5).value = f'=التراكر!M{tracker_row}'
    ws_reports.cell(row=row_idx, column=6).value = f'=التراكر!N{tracker_row}'
    ws_reports.cell(row=row_idx, column=7).value = f'=التراكر!O{tracker_row}'
    ws_reports.cell(row=row_idx, column=8).value = f'=التراكر!P{tracker_row}'
    ws_reports.cell(row=row_idx, column=9).value = f'=التراكر!Q{tracker_row}'
    ws_reports.cell(row=row_idx, column=10).value = f'=التراكر!R{tracker_row}'
    ws_reports.cell(row=row_idx, column=11).value = f'=التراكر!T{tracker_row}'
    ws_reports.cell(row=row_idx, column=12).value = f'=التراكر!S{tracker_row}'
    ws_reports.cell(row=row_idx, column=13).value = f'=التراكر!G{tracker_row}'
    ws_reports.cell(row=row_idx, column=14).value = f'=التراكر!H{tracker_row}'
    ws_reports.cell(row=row_idx, column=15).value = f'=التراكر!I{tracker_row}'
    ws_reports.cell(row=row_idx, column=16).value = f'=التراكر!K{tracker_row}'
    
    for col in range(1, 17):
        cell = ws_reports.cell(row=row_idx, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

for col in range(1, 17):
    ws_reports.column_dimensions[get_column_letter(col)].width = 16

# ==================== 6. Dashboard ====================
ws_dashboard = wb.create_sheet("Dashboard")
ws_dashboard.sheet_properties.rightToLeft = True

ws_dashboard['A1'] = "لوحة التحكم - نظام إجازات قسم المساحة"
ws_dashboard['A1'].font = Font(name='Arial', size=20, bold=True, color=DARK_BLUE)
ws_dashboard.merge_cells('A1:F1')

# إحصائيات عامة
ws_dashboard['A3'] = "إحصائيات عامة"
ws_dashboard['A3'].font = header_font
ws_dashboard['A3'].fill = PatternFill(start_color=GREEN, end_color=GREEN, fill_type='solid')
ws_dashboard.merge_cells('A3:C3')

ws_dashboard['A4'] = "عدد الموظفين:"
ws_dashboard['A4'].font = bold_font
ws_dashboard['B4'] = f'=COUNTA(الإعدادات!B5:B23)'
ws_dashboard['B4'].font = Font(name='Arial', size=14, bold=True, color=GREEN)

ws_dashboard['A5'] = "إجمالي الحضور هذا الشهر:"
ws_dashboard['A5'].font = bold_font
ws_dashboard['B5'] = f'=SUM(التراكر!C4:C22)'
ws_dashboard['B5'].font = Font(name='Arial', size=14, bold=True, color=DARK_BLUE)

ws_dashboard['A6'] = "إجمالي الإجازات المستحقة:"
ws_dashboard['A6'].font = bold_font
ws_dashboard['B6'] = f'=SUM(التراكر!G4:G22)'
ws_dashboard['B6'].font = Font(name='Arial', size=14, bold=True, color=ORANGE)

ws_dashboard['A7'] = "إجمالي رصيد الإجازات:"
ws_dashboard['A7'].font = bold_font
ws_dashboard['B7'] = f'=SUM(التراكر!I4:I22)'
ws_dashboard['B7'].font = Font(name='Arial', size=14, bold=True, color=PURPLE)

ws_dashboard['A8'] = "إجمالي رصيد بدل السهرة:"
ws_dashboard['A8'].font = bold_font
ws_dashboard['B8'] = f'=SUM(التراكر!K4:K22)'
ws_dashboard['B8'].font = Font(name='Arial', size=14, bold=True, color=PINK)

for col in range(1, 7):
    ws_dashboard.column_dimensions[get_column_letter(col)].width = 20

filename = "نظام_إجازات_المساحة_كامل.xlsx"
wb.save(filename)
print(f"✅ تم إنشاء الملف: {filename}")
print(f"📊 الملف يحتوي على {len(wb.sheetnames)} صفحات:")
for i, sheet in enumerate(wb.sheetnames, 1):
    print(f"  {i}. {sheet}")
print("\n🔗 المعادلات مترابطة:")
print("  - شيت الحضور → التراكر (COUNTIF)")
print("  - التراكر → التقارير (مرجع مباشر)")
print("  - التراكر → Dashboard (SUM)")
print("  - الإعدادات → Dashboard (COUNTA)")
