var appVersion = "1.5";
var clientVersion = window.localStorage.getItem("appVersion");
if (clientVersion == null || clientVersion != appVersion) {
    window.localStorage.clear();
    window.sessionStorage.clear();
}
window.localStorage.setItem("appVersion", appVersion);