import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from datetime import datetime
import calendar

wb = openpyxl.Workbook()

# ألوان احترافية
DARK_BLUE = "FF1F4E78"
MEDIUM_BLUE = "FF2E75B6"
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
PINK = "FFFF69B4"
LIGHT_PINK = "FFFCE4EC"
GRAY = "FF808080"
LIGHT_GRAY = "FFF2F2F2"
WHITE = "FFFFFFFF"
DARK_GRAY = "FF404040"

# خطوط
title_font = Font(name='Calibri', size=18, bold=True, color=DARK_BLUE)
subtitle_font = Font(name='Calibri', size=14, bold=True, color=MEDIUM_BLUE)
header_font = Font(name='Calibri', size=11, bold=True, color=WHITE)
subheader_font = Font(name='Calibri', size=10, bold=True, color=DARK_BLUE)
normal_font = Font(name='Calibri', size=10, color=DARK_GRAY)
bold_font = Font(name='Calibri', size=10, bold=True, color=DARK_GRAY)
highlight_font = Font(name='Calibri', size=12, bold=True, color=GREEN)

# حدود
thin_border = Border(
    left=Side(style='thin', color=LIGHT_BLUE),
    right=Side(style='thin', color=LIGHT_BLUE),
    top=Side(style='thin', color=LIGHT_BLUE),
    bottom=Side(style='thin', color=LIGHT_BLUE)
)
thick_border = Border(
    left=Side(style='medium', color=DARK_BLUE),
    right=Side(style='medium', color=DARK_BLUE),
    top=Side(style='medium', color=DARK_BLUE),
    bottom=Side(style='medium', color=DARK_BLUE)
)

# محاذاة
center_align = Alignment(horizontal='center', vertical='center', wrap_text=True)
right_align = Alignment(horizontal='right', vertical='center')
left_align = Alignment(horizontal='left', vertical='center')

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

days_in_month = 30
day_names = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
ATTENDANCE_TYPES = ["حاضر", "سهر", "عارضة حضور", "عارضة إجازة", "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب", "اعتيادية", "بدل سهرة", "-"]

# ==================== 1. Dashboard ====================
ws_dashboard = wb.active
ws_dashboard.title = "لوحة التحكم"
ws_dashboard.sheet_properties.rightToLeft = True

ws_dashboard.merge_cells('A1:F1')
ws_dashboard['A1'] = "📊 نظام إجازات قسم المساحة"
ws_dashboard['A1'].font = title_font
ws_dashboard['A1'].alignment = Alignment(horizontal='center', vertical='center')
ws_dashboard.row_dimensions[1].height = 40

ws_dashboard.merge_cells('A2:F2')
ws_dashboard['A2'] = "لوحة التحكم - نظرة عامة على النظام"
ws_dashboard['A2'].font = subtitle_font
ws_dashboard['A2'].alignment = Alignment(horizontal='center', vertical='center')
ws_dashboard.row_dimensions[2].height = 30

# إحصائيات رئيسية
stats = [
    ("👥 عدد الموظفين", f'=COUNTA(الإعدادات!B5:B23)', GREEN),
    ("✅ إجمالي الحضور", f'=SUM(التراكر!C4:C22)', MEDIUM_BLUE),
    ("️ إجمالي الإجازات المستحقة", f'=SUM(التراكر!G4:G22)', ORANGE),
    (" إجمالي رصيد الإجازات", f'=SUM(التراكر!I4:I22)', PURPLE),
    ("🌃 إجمالي رصيد بدل السهرة", f'=SUM(التراكر!K4:K22)', PINK),
]

for idx, (label, formula, color) in enumerate(stats, 4):
    row = idx + 2
    ws_dashboard.merge_cells(f'A{row}:C{row}')
    ws_dashboard[f'A{row}'] = label
    ws_dashboard[f'A{row}'].font = Font(name='Calibri', size=12, bold=True, color=color)
    ws_dashboard[f'A{row}'].alignment = right_align
    ws_dashboard[f'A{row}'].border = thick_border
    ws_dashboard[f'A{row}'].fill = PatternFill(start_color="20" + color[2:], end_color="20" + color[2:], fill_type='solid')
    
    ws_dashboard.merge_cells(f'D{row}:F{row}')
    ws_dashboard[f'D{row}'] = formula
    ws_dashboard[f'D{row}'].font = Font(name='Calibri', size=16, bold=True, color=color)
    ws_dashboard[f'D{row}'].alignment = center_align
    ws_dashboard[f'D{row}'].border = thick_border
    ws_dashboard[f'D{row}'].fill = PatternFill(start_color="10" + color[2:], end_color="10" + color[2:], fill_type='solid')
    
    ws_dashboard.row_dimensions[row].height = 35

ws_dashboard.column_dimensions['A'].width = 25
ws_dashboard.column_dimensions['B'].width = 15
ws_dashboard.column_dimensions['C'].width = 15
ws_dashboard.column_dimensions['D'].width = 20
ws_dashboard.column_dimensions['E'].width = 15
ws_dashboard.column_dimensions['F'].width = 15

# ==================== 2. الإعدادات ====================
ws_settings = wb.create_sheet("الإعدادات")
ws_settings.sheet_properties.rightToLeft = True

ws_settings.merge_cells('A1:D1')
ws_settings['A1'] = "⚙️ الإعدادات - الموظفين والقواعد"
ws_settings['A1'].font = title_font
ws_settings['A1'].alignment = center_align
ws_settings.row_dimensions[1].height = 40

ws_settings.merge_cells('A3:D3')
ws_settings['A3'] = "قائمة الموظفين"
ws_settings['A3'].font = header_font
ws_settings['A3'].fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_settings['A3'].alignment = center_align

for col, header in enumerate(["#", "الاسم", "الوظيفة", "النظام"], 1):
    cell = ws_settings.cell(row=4, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=MEDIUM_BLUE, end_color=MEDIUM_BLUE, fill_type='solid')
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
        if row % 2 == 0:
            cell.fill = PatternFill(start_color=LIGHT_BLUE, end_color=LIGHT_BLUE, fill_type='solid')

ws_settings.merge_cells('A26:C26')
ws_settings['A26'] = "📋 قواعد نظام الإجازات (المتدرج)"
ws_settings['A26'].font = header_font
ws_settings['A26'].fill = PatternFill(start_color=GREEN, end_color=GREEN, fill_type='solid')
ws_settings['A26'].alignment = center_align

for col, header in enumerate(["المرحلة", "الأيام", "القاعدة"], 1):
    cell = ws_settings.cell(row=27, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=MEDIUM_BLUE, end_color=MEDIUM_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

rules = [
    (" المرحلة 1", "أول 12 يوم", "3 أيام إجازة"),
    ("🥈 المرحلة 2", "من 13-18 يوم", "كل 4.5 يوم = 1 إجازة"),
    (" المرحلة 3", "من 19-25 يوم", "كل 5 أيام = 1 إجازة"),
    ("🏆 المرحلة 4", "من 26+ يوم", "كل 5 أيام = 1 إجازة"),
]

for row, rule in enumerate(rules, 28):
    for col, value in enumerate(rule, 1):
        cell = ws_settings.cell(row=row, column=col)
        cell.value = value
        cell.font = bold_font
        cell.alignment = center_align
        cell.border = thin_border
        cell.fill = PatternFill(start_color=LIGHT_GREEN, end_color=LIGHT_GREEN, fill_type='solid')

ws_settings.merge_cells('A34:C34')
ws_settings['A34'] = "⚠️ قواعد خاصة"
ws_settings['A34'].font = header_font
ws_settings['A34'].fill = PatternFill(start_color=ORANGE, end_color=ORANGE, fill_type='solid')
ws_settings['A34'].alignment = center_align

for col, header in enumerate(["النوع", "القاعدة"], 1):
    cell = ws_settings.cell(row=35, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=MEDIUM_BLUE, end_color=MEDIUM_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

special_rules = [
    ("❌ الغياب", "كل يوم غياب يخصم 2 يوم من الحضور"),
    ("🌃 السهر", "يضيف يوم حضور + يوم بدل سهرة"),
    ("🌙 بدل سهرة", "يخصم من رصيد بدل السهرة"),
    ("🟡 عارضة حضور", "تُحسب كحضور"),
    ("🏖️ عارضة إجازة", "تُحسب كإجازة مأخوذة"),
]

for row, rule in enumerate(special_rules, 36):
    for col, value in enumerate(rule, 1):
        cell = ws_settings.cell(row=row, column=col)
        cell.value = value
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border

ws_settings.column_dimensions['A'].width = 18
ws_settings.column_dimensions['B'].width = 28
ws_settings.column_dimensions['C'].width = 32
ws_settings.column_dimensions['D'].width = 15

# ==================== 3. شيت الحضور ====================
ws_attendance = wb.create_sheet("شيت الحضور")
ws_attendance.sheet_properties.rightToLeft = True

ws_attendance.merge_cells('A1:AF1')
ws_attendance['A1'] = " شيت الحضور والغياب اليومي - يونيو 2026"
ws_attendance['A1'].font = title_font
ws_attendance['A1'].alignment = center_align
ws_attendance.row_dimensions[1].height = 40

ws_attendance['A2'] = "الموظف"
ws_attendance['A2'].font = header_font
ws_attendance['A2'].fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_attendance['A2'].alignment = center_align
ws_attendance['A2'].border = thick_border

for day in range(1, days_in_month + 1):
    col = day + 1
    date = datetime(2026, 6, day)
    day_name = day_names[date.weekday()]
    
    cell = ws_attendance.cell(row=2, column=col)
    cell.value = f"{day}\n{day_name}"
    cell.font = header_font
    cell.fill = PatternFill(start_color=MEDIUM_BLUE, end_color=MEDIUM_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border
    
    if day_name == "الجمعة":
        cell.fill = PatternFill(start_color=RED, end_color=RED, fill_type='solid')

total_col = days_in_month + 2
ws_attendance.cell(row=2, column=total_col).value = "الإجمالي"
ws_attendance.cell(row=2, column=total_col).font = header_font
ws_attendance.cell(row=2, column=total_col).fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
ws_attendance.cell(row=2, column=total_col).alignment = center_align
ws_attendance.cell(row=2, column=total_col).border = thick_border

for row_idx, emp in enumerate(employees, 3):
    ws_attendance.cell(row=row_idx, column=1).value = emp[0]
    ws_attendance.cell(row=row_idx, column=1).font = bold_font
    ws_attendance.cell(row=row_idx, column=1).alignment = right_align
    ws_attendance.cell(row=row_idx, column=1).border = thin_border
    if row_idx % 2 == 0:
        ws_attendance.cell(row=row_idx, column=1).fill = PatternFill(start_color=LIGHT_BLUE, end_color=LIGHT_BLUE, fill_type='solid')
    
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
    total_cell.value = f'=COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"حاضر")&"/"&COUNTIF(B{row_idx}:{get_column_letter(days_in_month+1)}{row_idx},"غياب")'
    total_cell.font = bold_font
    total_cell.alignment = center_align
    total_cell.border = thin_border

from openpyxl.worksheet.datavalidation import DataValidation
dv = DataValidation(type="list", formula1='"حاضر,سهر,عارضة حضور,عارضة إجازة,مرضي,رسمية,سنوية,غياب,بدون مرتب,اعتيادية,بدل سهرة,-"', allow_blank=True)
for row_idx in range(3, 3 + len(employees)):
    for col in range(2, days_in_month + 2):
        dv.add(ws_attendance.cell(row=row_idx, column=col))
ws_attendance.add_data_validation(dv)

ws_attendance.column_dimensions['A'].width = 22
for col in range(2, days_in_month + 2):
    ws_attendance.column_dimensions[get_column_letter(col)].width = 9
ws_attendance.column_dimensions[get_column_letter(total_col)].width = 16

# ==================== 4. التراكر ====================
ws_tracker = wb.create_sheet("التراكر")
ws_tracker.sheet_properties.rightToLeft = True

ws_tracker.merge_cells('A1:T1')
ws_tracker['A1'] = "📊 التراكر - رصيد الإجازات والحضور"
ws_tracker['A1'].font = title_font
ws_tracker['A1'].alignment = center_align
ws_tracker.row_dimensions[1].height = 40

headers_tracker = [
    "الموظف", "الوظيفة", "إجمالي الحضور", "أيام الغياب",
    "الحضور المحسوب", "الدورات المكتملة",
    "إجازات مستحقة", "إجازات مأخوذة", "رصيد الإجازات",
    "أيام السهر", "رصيد بدل السهرة", "عارضة حضور",
    "عارضة إجازة", "مرضي", "رسمية", "سنوية", "غياب", "بدون مرتب", "بدل سهرة", "اعتيادية"
]

for col, header in enumerate(headers_tracker, 1):
    cell = ws_tracker.cell(row=2, column=col)
    cell.value = header
    cell.font = header_font
    cell.fill = PatternFill(start_color=DARK_BLUE, end_color=DARK_BLUE, fill_type='solid')
    cell.alignment = center_align
    cell.border = thin_border

attendance_sheet = "شيت الحضور"

for row_idx, emp in enumerate(employees, 3):
    emp_row = row_idx
    
    ws_tracker.cell(row=row_idx, column=1).value = emp[0]
    ws_tracker.cell(row=row_idx, column=2).value = emp[1]
    ws_tracker.cell(row=row_idx, column=3).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"حاضر")'
    ws_tracker.cell(row=row_idx, column=4).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"غياب")'
    ws_tracker.cell(row=row_idx, column=5).value = f'=MAX(0,C{row_idx}-D{row_idx}*2)'
    ws_tracker.cell(row=row_idx, column=6).value = f'=INT(E{row_idx}/12)'
    ws_tracker.cell(row=row_idx, column=7).value = f'=IF(E{row_idx}>=26,3+INT((E{row_idx}-12)/5),IF(E{row_idx}>=19,3+INT((E{row_idx}-12)/4.5),IF(E{row_idx}>=13,3,IF(E{row_idx}>=12,3,0))))'
    ws_tracker.cell(row=row_idx, column=8).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"عارضة إجازة")+COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"اعتيادية")'
    ws_tracker.cell(row=row_idx, column=9).value = f'=MAX(0,G{row_idx}-H{row_idx})'
    ws_tracker.cell(row=row_idx, column=10).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"سهر")'
    ws_tracker.cell(row=row_idx, column=11).value = f'=MAX(0,J{row_idx}-COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"بدل سهرة"))'
    
    for col_idx in range(12, 21):
        col_map = {12: "عارضة حضور", 13: "عارضة إجازة", 14: "مرضي", 15: "رسمية", 16: "سنوية", 17: "غياب", 18: "بدون مرتب", 19: "بدل سهرة", 20: "اعتيادية"}
        ws_tracker.cell(row=row_idx, column=col_idx).value = f'=COUNTIF(\'{attendance_sheet}\'!B{emp_row}:{get_column_letter(days_in_month+1)}{emp_row},"{col_map[col_idx]}")'
    
    for col in range(1, 21):
        cell = ws_tracker.cell(row=row_idx, column=col)
        cell.font = normal_font
        cell.alignment = center_align
        cell.border = thin_border
        if row_idx % 2 == 0:
            cell.fill = PatternFill(start_color=LIGHT_BLUE, end_color=LIGHT_BLUE, fill_type='solid')
    
    # تمييز رصيد الإجازات
    ws_tracker.cell(row=row_idx, column=9).font = highlight_font
    ws_tracker.cell(row=row_idx, column=11).font = Font(name='Calibri', size=10, bold=True, color=PINK)

for col in range(1, 21):
    ws_tracker.column_dimensions[get_column_letter(col)].width = 16

# ==================== 5. الإجازات النظامية ====================
ws_vacations = wb.create_sheet("الإجازات النظامية")
ws_vacations.sheet_properties.rightToLeft = True

ws_vacations.merge_cells('A1:J1')
ws_vacations['A1'] = "📋 جدول الإجازات النظامية"
ws_vacations['A1'].font = title_font
ws_vacations['A1'].alignment = center_align
ws_vacations.row_dimensions[1].height = 40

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
        if row % 2 == 0:
            cell.fill = PatternFill(start_color=LIGHT_BLUE, end_color=LIGHT_BLUE, fill_type='solid')

widths = [5, 22, 13, 13, 13, 13, 13, 13, 13, 28]
for col, width in enumerate(widths, 1):
    ws_vacations.column_dimensions[get_column_letter(col)].width = width

# ==================== 6. التقارير ====================
ws_reports = wb.create_sheet("التقارير")
ws_reports.sheet_properties.rightToLeft = True

ws_reports.merge_cells('A1:P1')
ws_reports['A1'] = "📈 التقرير الشامل"
ws_reports['A1'].font = title_font
ws_reports['A1'].alignment = center_align
ws_reports.row_dimensions[1].height = 40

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
        if row_idx % 2 == 0:
            cell.fill = PatternFill(start_color=LIGHT_BLUE, end_color=LIGHT_BLUE, fill_type='solid')

for col in range(1, 17):
    ws_reports.column_dimensions[get_column_letter(col)].width = 17

# حفظ الملف
filename = "نظام_إجازات_المساحة_احترافي.xlsx"
wb.save(filename)
print(f"✅ تم إنشاء الملف الاحترافي: {filename}")
print(f"📊 يحتوي على {len(wb.sheetnames)} صفحات:")
for i, sheet in enumerate(wb.sheetnames, 1):
    print(f"  {i}. {sheet}")
