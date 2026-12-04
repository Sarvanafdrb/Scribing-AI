/** Admin routes clinical staff (e.g. doctors with IP duties) may open without admin-panel home. */
export const isIpStaffAdminRoute = (pathname: string): boolean =>
  pathname.startsWith("/ip-billing") ||
  pathname.startsWith("/ip-catalog") ||
  pathname.startsWith("/ip-rounds") ||
  pathname.startsWith("/ip-pharmacy") ||
  pathname.startsWith("/ip-census") ||
  pathname.startsWith("/ip-nursing");