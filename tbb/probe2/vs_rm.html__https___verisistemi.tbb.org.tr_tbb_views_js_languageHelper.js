var i18n = {
    tr: {},
    en: {}
};

var currentLanguage = lsGet("language");
if (!currentLanguage) {
    currentLanguage = 'tr';
    lsSet("language", currentLanguage);
}

function changeLanguage(language) {
    lsSet("language", language);
    window.location.reload();
}

function l(key) {
    if (i18n[currentLanguage].hasOwnProperty(key)) {
        return i18n[currentLanguage][key];
    }
    return key;
}