var months = ['Ocak', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']; //undefined olmaması için iki adet Ocak ayı eklendi
if (currentLanguage == "en") {
    months = ['January', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
}
var rangeSelector;

var panelIds = {};
panelIds.maliTablolar = "#maliTablolarTree";
panelIds.bankaGruplari = "#bankaGruplariTree";
panelIds.bankalar = "#bankalarList";

var mlt_data_maliTablolar = {};
var mlt_data_donemler = {};
var mlt_data_bankalar = {};
var mlt_data_bankaGruplari = {};
var mlt_data_bankaGruplariDonem = {};
var mlt_data_donemlerArr = new Array();

var blg_data_bolgeler = {};
var blg_data_parametreler_all = {};
var blg_data_parametreler_distinct_by_params = {};
var blg_data_parametreler_distinct_by_bolge = {};
var screenWidth = (jQuery(window).width());


var kkb_data_rapor_adlari = {};
var kkb_data_kategoriler = {};
var kkb_data_yillar = {};

var activePivots = {};



function cacheBolgelerData() {
    var deferred = jQuery.Deferred();
    getBlgParametrelerAll().done(function(responseJSON) {
        var arr = responseJSON;
        if (currentLanguage == "en") {
            arr.forEach(function(parametre) {
                parametre.TR_ADI = parametre.EN_ADI ? parametre.EN_ADI : parametre.TR_ADI;
                parametre.PARAMETRE = parametre.PARAMETRE_EN ? parametre.PARAMETRE_EN : parametre.PARAMETRE;
            });
        }

        for (var i = 0; i < arr.length; i++) {
            blg_data_parametreler_all[arr[i].UNIQUE_KEY] = arr[i];
        }

        var arrByParams = arr.distinctArrayByKey("PARAMETRE_UK");
        for (var i = 0; i < arrByParams.length; i++) {
            blg_data_parametreler_distinct_by_params[arrByParams[i].PARAMETRE_UK] = arrByParams[i];
        }

        var arrByBolgeler = arr.distinctArrayByKey("IL_BOLGE_KEY");
        for (var i = 0; i < arrByBolgeler.length; i++) {
            blg_data_parametreler_distinct_by_bolge[arrByBolgeler[i].IL_BOLGE_KEY] = arrByBolgeler[i];
        }
        getBlgBolgelerAll().done(function(responseJSON) {
            var arr = responseJSON;
            if (currentLanguage == "en") {
                arr.forEach(function(bolge) {
                    bolge.TR_ADI = bolge.EN_ADI ? bolge.EN_ADI : bolge.TR_ADI;
                });
            }
            for (var i = 0; i < arr.length; i++) {
                blg_data_bolgeler[arr[i].KEY] = arr[i];
            }
            deferred.resolve();
        });
    });
    return deferred.promise()



}

function cacheKkbData() {
    var deferred = jQuery.Deferred();
    getKkbYillarAll().done(function(responseJSON) {
        for (var i = 0; i < responseJSON.length; i++) {
            kkb_data_yillar[responseJSON[i].DONEM] = responseJSON[i];
        }
        getKkbKategorilerAll([]).done(function(responseJSON) {
            for (var i = 0; i < responseJSON.length; i++) {
                kkb_data_kategoriler[responseJSON[i].UK_KATEGORI] = responseJSON[i];
            }
            getKkbRaporAdiAll().done(function(responseJSON) {
                for (var i = 0; i < responseJSON.length; i++) {
                    kkb_data_rapor_adlari[responseJSON[i].UK_RAPOR] = responseJSON[i];
                }
                deferred.resolve();
            });
        });
    });

    return deferred.promise();
}

function cacheMaliTablolarData(callback, param) {

    var deferred = jQuery.Deferred();
    getDonemler().done(function(responseJSON) {
        fillDataDonemler(responseJSON);
        mlt_data_donemlerArr = responseJSON;

        getBanks([], []).done(function(responseJSON) {
            fillDataBankalar(responseJSON);
            getBankGroups([], []).done(function(responseJSON) {
                fillDataBankaGruplari(responseJSON);
                deferred.resolve();
            });
        });

    });
    return deferred.promise();
}

function cacheMaliTablolarData_dynamique(donemlerIds, bankalarIds) {
    var deffered = jQuery.Deferred();
    getParameters(donemlerIds, bankalarIds).done(function(responseJSON) {
        fillDataMaliTablolar(responseJSON);
        deffered.resolve();
    });
    return deffered.promise();
}

function cacheMaliTablolarDataAll() {
    var deffered = jQuery.Deferred();
    getParametersAll().done(function(responseJSON) {
        fillDataMaliTablolar(responseJSON);
        deffered.resolve();
    });
    return deffered.promise();
}

function fillDataDonemler(response) {
    mlt_data_donemler = {};
    for (var i = 0; i < response.length; i++) {
        response[i].AY_STR = months[response[i].AY];
        response[i].ORDER_VAL = parseInt(response[i].YIL + "" + (response[i].AY < 10 ? ("0" + response[i].AY) : response[i].AY));
        mlt_data_donemler[response[i]["KEY"]] = response[i];
    }
}

function fillDataMaliTablolar(response) {
    mlt_data_maliTablolar = {};
    for (var i = 0; i < response.length; i++) {
        mlt_data_maliTablolar[response[i]["UNIQUE_KEY"]] = response[i];
    }
}

function fillDataBankalar(response) {
    mlt_data_bankalar = {};
    for (var i = 0; i < response.length; i++) {
        mlt_data_bankalar[response[i]["BANKA_KODU"]] = response[i];
    }
}

function fillDataBankaGruplari(response) {
    mlt_data_bankaGruplari = {};
    for (var i = 0; i < response.length; i++) {
        mlt_data_bankaGruplari[response[i]["GRUP_NO"]] = response[i];
    }
}