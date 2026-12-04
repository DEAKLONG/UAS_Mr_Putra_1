async function initLayout(activePage, pageTitle) {
    // 1. Validasi sesi login
    const userRaw = sessionStorage.getItem("user");
    if (!userRaw) {
        window.location.replace("../login/login.html");
        return null;
    }
    const user = JSON.parse(userRaw);

    // 2. Muat komponen Sidebar & Topbar secara bersamaan
    await Promise.all([
        initSidebar(activePage),
        initTopbar(pageTitle, user)
    ]);

    return user;
}