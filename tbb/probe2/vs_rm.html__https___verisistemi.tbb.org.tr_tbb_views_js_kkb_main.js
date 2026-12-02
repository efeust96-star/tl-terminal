initTour("kkb");
var months = ['Ocak', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']; //undefined olmaması için iki adet Ocak ayı eklendi
var monthsEn = ['January', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var monthMap = {};
for (var i = 0; i < months.length; i++) {
    monthMap[months[i]] = months[i];
}

if (currentLanguage == "en") {
    for (var i = 0; i < months.length; i++) {
        monthMap[months[i]] = monthsEn[i];
    }
    months = monthsEn;
}
var pageElements = {};
pageElements.kategoriler = jQuery("#kategorilerList")[0];
pageElements.yillar = jQuery("#yillarList")[0];
pageElements.raporAdi = jQuery("#raporAdiList")[0];

//--- filter basket variables
var selected = {};
selected.kategoriler = [];
selected.yillar = [];
selected.raporAdi = [];

jQuery(document).ready(function() {
    //dil islemleri
    $("#reportName").text(l("reportName"));
    $("#categoriesName").text(l("categories"));
    $("#periodName").text(l("period"));
    $("#kkbHeader").text(l("kkbHeader"));
    $("button[tag='clear']").text(l("clear"));
    $("button[tag='takeReport']").text(l("takeReport"));
    $("span[tag='reportResult']").text(l("reportResult"));
    $("span[tag='reportChart']").text(l("reportChart"));

    loaderOnFilterPanel(pageElements.yillar);
    loaderOnFilterPanel(pageElements.raporAdi);
    cacheKkbData().done(function() {
        initFields();
        loaderOffFilterPanel(pageElements.yillar);
        loaderOffFilterPanel(pageElements.raporAdi);
    })
    jQuery(".filter-panel-node").click(function() {
        jQuery(".filter-panel-node").removeClass("active");
        jQuery(this).addClass("active");
    });

    jQuery(".section-header").click(function() {
        (jQuery(this).closest('.filter-section').hasClass("expand")) ? jQuery(this).closest('.filter-section').removeClass("expand"): jQuery(this).closest('.filter-section').addClass("expand");
    });

});

function initFields() {

    if (lsGet("kkb_selected") != null) {
        selected = lsGet("kkb_selected");
        templateControl();
        filterBasketHandler();
    }
    var lsYillar = selected.yillar.produceSubArray("DONEM");

    var yillarArr = getArrayFromObject(kkb_data_yillar);
    var raporAdiArr = getArrayFromObject(kkb_data_rapor_adlari);

    objYillar.init(pageElements.yillar, yillarArr, lsYillar);
    objKategoriler.init(pageElements.kategoriler, null);
    objRaporAdi.init(pageElements.raporAdi, raporAdiArr);
}



function isEmpty(obj) {
    for (var key in obj) {
        if (obj.hasOwnProperty(key))
            return false;
    }
    return true;
}


function reloadKategoriler(filters) {
    var deferred = $.Deferred();
    loaderOnFilterPanel(pageElements.kategoriler);
    getKkbKategorilerAll(filters).done(function(responseJSON) {
        objKategoriler.init(pageElements.kategoriler, responseJSON);
        loaderOffFilterPanel(pageElements.kategoriler);
        deferred.resolve();
    });
    return deferred.promise();
}

function reloadRaporAdi() {
    loaderOnFilterPanel(pageElements.raporAdi);
    getKkbRaporAdiAll(selected.yillar, selected.kategoriler).done(function(responseJSON) {
        objRaporAdi.init(pageElements.raporAdi, responseJSON);
        loaderOffFilterPanel(pageElements.raporAdi);
    });
}


function templateControl() {
    var templateObj = lsGet('template');
    if (templateObj) {
        if (templateObj.donems != undefined && templateObj.bankas != undefined &&
            templateObj.grups != undefined && templateObj.tablos != undefined &&
            templateObj.selected != undefined && templateObj.reportType != undefined &&
            templateObj.birimVal != undefined) {

            if (parseInt(templateObj.reportType) == 4) {

                //yillar
                selected.yillar = new Array();
                for (var i = 0; i < templateObj.kkb_terms.length; i++) {
                    selected.yillar.push(kkb_data_yillar[templateObj.kkb_terms[i]]);
                }

                //kategoriler
                selected.kategoriler = new Array();
                for (var i = 0; i < templateObj.bankas.length; i++) {
                    selected.kategoriler.push(kkb_data_kategoriler[templateObj.bankas[i]]);
                }

                //rapor adlari
                selected.raporAdi = new Array();
                for (var i = 0; i < templateObj.tablos.length; i++) {
                    selected.raporAdi.push(kkb_data_rapor_adlari[templateObj.tablos[i].reportname]);
                }

                selected.birim = parseInt(templateObj.birimVal);
                selected.PERSON = templateObj.selected.PERSON;
                selected.COUNT = templateObj.selected.COUNT;
                selected.AMOUNT = templateObj.selected.AMOUNT;

                lsSet("template", {});
            }
        }
    }
}