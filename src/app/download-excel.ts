export function downloadExcelTemplate() {
  const link = document.createElement('a');
  link.href = '/نظام_إجازات_قسم_المساحة.xlsx';
  link.download = 'نظام_إجازات_قسم_المساحة.xlsx';
  link.click();
}
