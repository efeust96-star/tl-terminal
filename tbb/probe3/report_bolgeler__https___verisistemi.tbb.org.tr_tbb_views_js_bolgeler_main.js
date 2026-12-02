initTour("blg");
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
pageElements.bolgeler = jQuery("#bolgelerList")[0];
pageElements.yillar = jQuery("#yillarList")[0];
pageElements.parametreler = jQuery("#parametrelerList")[0];


var paramCounts = {};
paramCounts.bolgeler = '';
paramCounts.yillar = '';
paramCounts.parametreler = '';

//--- filter basket variables
var selected = {};
selected.bolgeler = [];
selected.yillar = [];
selected.parametreler = [];

var hasChange = {};
hasChange.bolgeler = false;
hasChange.yillar = false;
hasChange.parametreler = false;

var mobileRefresh = {};
mobileRefresh.bolgeler = false;
mobileRefresh.yillar = false;
mobileRefresh.parametreler = false;

jQuery(document).ready(function() {

    setLanguage();

    assignMouseEvents();
    jQuery(".filter-panel-node").click(function() {
        jQuery(".filter-panel-node").removeClass("active");
        jQuery(this).addClass("active");
    });

    var selected_ls = lsGet('blg_selected');
    if (selected_ls != undefined) {
        selected = selected_ls;
        if (selected.bolgeler != undefined) {
            if (selected.bolgeler.length == undefined) {
                selected.bolgeler = [];
            }
        }
        if (selected.parametreler != undefined) {
            if (selected.parametreler.length == undefined) {
                selected.parametreler = [];
            }
        }
        if (selected.yillar != undefined) {
            if (selected.yillar.length == undefined) {
                selected.yillar = [];
            }
        }
    }
    templateControl();

    jQuery(".section-header").click(function() {
        (jQuery(this).closest('.filter-section').hasClass("expand")) ? jQuery(this).closest('.filter-section').removeClass("expand"): jQuery(this).closest('.filter-section').addClass("expand");
    });

    cacheBolgelerData().done(function() {
        initFields();
    });
});

function setLanguage() {
    $(".page-header-text").text(l("header"));
    $("#regions").text(l("regions"));
    $("#period").text(l("period"));
    $("#parameters").text(l("parameters"));
    $("#filter-clear").text(l("filter-clear"));
    $("#filter-unit").text(l("filter-unit"));
    $("#filter-parameters").text(l("parameters"));
    $("#filter-period").text(l("period"));
    $("#filter-regions").text(l("regions"));
    $("#report-btn").text(l("filter-report"));
    $("#blgFilters").text(l("filters"));
    $("span[tag='regions']").text(l("regions"));
    $("span[tag='period']").text(l("period"));
    $("span[tag='parameters']").text(l("parameters"));
    $("span[tag='reportResult']").text(l("reportResult"));
    $("span[tag='reportChart']").text(l("reportChart"));

}

function initFields() {
    loaderOnFilterPanel(pageElements.yillar);
    getBlgYillar([], []).done(function(responseJSON) {
        objYillar.init(pageElements.yillar, responseJSON, selected.yillar);
        loaderOffFilterPanel(pageElements.yillar);
        filterBasketHandler(1);
    });

    reloadBolgeler();
    reloadParametreler();
}


function isEmpty(obj) {
    for (var key in obj) {
        if (obj.hasOwnProperty(key))
            return false;
    }
    return true;
}

function assignMouseEvents() {

    jQuery(".mouseleave-trigger").mouseleave(function() {
        var name = jQuery(this).attr("data-name");

        if (name == 'bolgeler' && hasChange.bolgeler == true) {
            reloadParametreler();
            reloadYillar();
            hasChange.bolgeler = false;
        }
        if (name == 'yillar' && hasChange.yillar == true) {
            reloadBolgeler();
            reloadParametreler();
            hasChange.yillar = false;
        }
        if (name == 'parametreler' && hasChange.parametreler == true) {
            reloadBolgeler();
            reloadYillar();
            hasChange.parametreler = false;
        }
    });
}

function mobileRefreshNodes(nodeName) {
    if (nodeName == 'bolgeler' && mobileRefresh.bolgeler == true) {
        reloadBolgeler();
        mobileRefresh.bolgeler = false;
    }
    if (nodeName == 'yillar' && mobileRefresh.yillar == true) {
        reloadYillar();
        mobileRefresh.yillar = false;
    }
    if (nodeName == 'parametreler' && mobileRefresh.parametreler == true) {
        reloadParametreler();
        mobileRefresh.parametreler = false;
    }
}

function reloadBolgeler() {
    loaderOnFilterPanel(pageElements.bolgeler);
    getBlgBolgeler(selected.yillar, selected.parametreler).done(function(responseJSON) {
        if (currentLanguage == "en") {
            responseJSON.forEach(function(bolge) {
                bolge.TR_ADI = bolge.EN_ADI ? bolge.EN_ADI : bolge.TR_ADI;
            });
        }

        var arrIsBolge = responseJSON.filterByKey("ISBOLGE", true);
        arrIsBolge.sortAlphabetically("TR_ADI", false);

        var arrNotBolge = responseJSON.filterByKey("ISBOLGE", false);
        arrNotBolge.sortAlphabetically("TR_ADI", false);

        var resultArr = arrIsBolge.concat(arrNotBolge);
        objBolgeler.init(pageElements.bolgeler, resultArr, selected.bolgeler);
        loaderOffFilterPanel(pageElements.bolgeler);
        filterBasketHandler(0);
    });
}

function reloadYillar() {
    loaderOnFilterPanel(pageElements.yillar);
    getBlgYillar(selected.bolgeler, selected.parametreler).done(function(responseJSON) {
        objYillar.init(pageElements.yillar, responseJSON, selected.yillar);
        loaderOffFilterPanel(pageElements.yillar);
        filterBasketHandler(1);
    });

}

function reloadParametreler() {
    loaderOnFilterPanel(pageElements.parametreler);
    getBlgParametreler(selected.yillar, selected.bolgeler).done(function(responseJSON) {
        if (currentLanguage == "en") {
            responseJSON.forEach(function(parametre) {
                parametre.TR_ADI = parametre.EN_ADI ? parametre.EN_ADI : parametre.TR_ADI;
                parametre.PARAMETRE = parametre.PARAMETRE_EN ? parametre.PARAMETRE_EN : parametre.PARAMETRE;
            });
        }
        objParametreler.init(pageElements.parametreler, responseJSON, selected.parametreler);
        loaderOffFilterPanel(pageElements.parametreler);
        filterBasketHandler(2);
    });
}

function templateControl() {
    var templateObj = lsGet('template');
    if (templateObj) {
        if (templateObj.donems != undefined && templateObj.bankas != undefined &&
            templateObj.grups != undefined && templateObj.tablos != undefined &&
            templateObj.selected != undefined && templateObj.reportType != undefined &&
            templateObj.birimVal != undefined) {

            if (parseInt(templateObj.reportType) == 3) {

                selected.yillar = templateObj.donems;
                selected.bolgeler = templateObj.bankas;

                selected.parametreler = new Array();
                for (var i = 0; i < templateObj.tablos.length; i++) {
                    selected.parametreler.push(templateObj.tablos[i].param);
                }

                selected.birim = parseInt(templateObj.birimVal);
                selected.TOPLAM = templateObj.selected.TOPLAM;
                selected.TP = templateObj.selected.TP;
                selected.YP = templateObj.selected.YP;

                lsSet("template", {});
            }
        }
    }
}