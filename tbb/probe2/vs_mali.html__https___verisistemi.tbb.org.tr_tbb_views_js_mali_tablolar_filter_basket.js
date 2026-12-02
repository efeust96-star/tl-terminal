var dxDecimalSelector, dxBirimSelector, dxTPSelector, dxYPSelector, dxToplamSelector, removeAllPopup;

var removeAllDialogTemplate = "<div class='dialog-text-container'>" +
    "<span class='dialog-text'></span>" +
    "<div class='dialog-operations'> <div id='removeApply'></div> <div id='removeCancel'></div> </div> " +
    "</div>"

var currentRemoveMode = 0;



jQuery(document).ready(function() {
    createRemoveAllPopup();

    selected.decimal = ".";
    if (lsGet('mlt_selected') != null) {
        if (lsGet('mlt_selected').decimal == undefined) {
            lsSet("mlt_selected", selected);
        } else {
            selected.decimal = lsGet('mlt_selected').decimal;
        }
    } else {
        lsSet("mlt_selected", selected);
    }

    $("#fbasDecimalTitle").append(l("decimalSeparator"));

});

function filterBasketHandler(target, displayName) {
    jQuery(".filter-btn").addClass("active");
    jQuery("#report-btn").addClass("active");
    createBirimSelector();
    createDegerSelector();
    switch (target) {
        case 0:
            var temp = handlerFilterBasket_maliTablolar("#fbasMaliKayitlar", displayName, "UNIQUE_KEY", "UST_UK", removeFromBasket_maliTablo, props_maliTablolar, mlt_data_maliTablolar);
            selected.maliTablolarArr = temp.nodes;
            dx_fbs_maliTablolar = temp.instance;
            lsSet("mlt_selected", selected);
            lsSet("mlt_props_maliTablolar", props_maliTablolar);
            paramCounts.maliTablolar = selected.maliTablolarArr.length;
            break;
        case 2:
            if (currentLanguage == "en") {
                displayName = "ENG_ADI";
            }
            var temp = handlerFilterBasket_bankaGruplari("#fbasBankaGruplari", displayName, "GRUP_NO", "UST_GRUP_NO", removeFromBasket_bankaGrup, props_bankaGruplari, mlt_data_bankaGruplari);
            selected.bankaGruplariArr = temp.nodes;
            dx_fbs_bankaGruplari = temp.instance;
            setParamsForApi();
            paramCounts.bankaGruplari = selected.bankaGruplariArr.length;
            lsSet("mlt_selected", selected);
            lsSet("mlt_props_bankaGruplari", props_bankaGruplari);
            break;
        case 3:
            filterBasketBankalar();
            lsSet("mlt_selected", selected);
            paramCounts.bankalar = selected.bankalarIds.length;
            break;
        case 4:
            filterBasketDonemler();
            lsSet("mlt_selected", selected);
            paramCounts.donemler = selected.donemlerIds.length;
            break;
    }

    assignSectionHeaderCounts();
    openFilterBasket();
}

function createBirimSelector() {

    selected.birim == undefined ? selected.birim = 1000 : selected.birim = selected.birim;

    var dotDecimal = [{ value: 1, text: "1 TL" },
        { value: 1000, text: "1.000 TL" },
        { value: 1000000, text: "1.000.000 TL" },
        { value: 1000000000, text: "1.000.000.000 TL" }
    ];

    var commaDecimal = [{ value: 1, text: "1 TL" },
        { value: 1000, text: "1,000 TL" },
        { value: 1000000, text: "1,000,000 TL" },
        { value: 1000000000, text: "1,000,000,000 TL" }
    ];

    dxDecimalSelector = $("#fbasDecimal").dxSelectBox({
        dataSource: [
            { value: ".", text: l("decimalComma") },
            { value: ",", text: l("decimalDot") }
        ],
        value: selected.decimal,
        valueExpr: "value",
        displayExpr: "text",
        onValueChanged: function(e) {
            selected.decimal = e.value;
            lsSet("mlt_selected", selected);
            if (e.value == ".") {
                dxBirimSelector.option("dataSource", dotDecimal);
            } else {
                dxBirimSelector.option("dataSource", commaDecimal);
            }
        }
    }).dxSelectBox("instance");

    dxBirimSelector = $("#fbasBirimler").dxSelectBox({
        dataSource: lsGet('mlt_selected').decimal == "." ? dotDecimal : commaDecimal,
        value: selected.birim,
        valueExpr: "value",
        displayExpr: "text",
        onValueChanged: function(e) {
            selected.birim = e.value;
            lsSet("mlt_selected", selected);
        }
    }).dxSelectBox("instance");
}

function createDegerSelector() {

    selected.TP == undefined ? selected.TP = false : selected.TP = selected.TP;
    selected.YP == undefined ? selected.YP = false : selected.YP = selected.YP;
    selected.TOPLAM == undefined ? selected.TOPLAM = false : selected.TOPLAM = selected.TOPLAM;
    dxTPSelector = $("#fbasDegerlerTP").dxCheckBox({
        text: currentLanguage == 'tr' ? "TP" : "TC",
        value: selected.TP,
        onValueChanged: function(e) {
            selected.TP = e.value;
            lsSet("mlt_selected", selected);
        }
    }).dxCheckBox("instance");
    $("#fbasDegerlerYP").dxCheckBox({
        text: currentLanguage == 'tr' ? "YP" : "FC",
        value: selected.YP,
        onValueChanged: function(e) {
            selected.YP = e.value;
            lsSet("mlt_selected", selected);
        }
    }).dxCheckBox("instance");
    $("#fbasDegerlerToplam").dxCheckBox({
        text: currentLanguage == 'tr' ? "Toplam" : "Total",
        value: selected.TOPLAM,
        onValueChanged: function(e) {
            selected.TOPLAM = e.value;
            lsSet("mlt_selected", selected);
        }
    }).dxCheckBox("instance");
}

function filterBasketDonemler() {
    innerHTML_donemler = '';
    var map = {};
    for (var i = 0; i < selected.donemlerIds.length; i++) {
        if (selected.donemlerIds[i] != undefined) {
            /*
            innerHTML_donemler += '<li class="li-bubble"><span>' +
            mlt_data_donemler[selected.donemlerIds[i]].YIL + ' ' + months[mlt_data_donemler[selected.donemlerIds[i]].AY] +
            '</span><div class="bubble-action" onclick="removeFromBasket_donem(' + selected.donemlerIds[i] + ')"><i class="fas fa-times"></i></div></li>';
            */
            var sortKey = parseInt(mlt_data_donemler[selected.donemlerIds[i]].YIL) * 12 + parseInt(mlt_data_donemler[selected.donemlerIds[i]].AY);
            var donem = mlt_data_donemler[selected.donemlerIds[i]].YIL + ' ' + months[mlt_data_donemler[selected.donemlerIds[i]].AY];
            map[selected.donemlerIds[i]] = {
                id: selected.donemlerIds[i],
                text: donem,
                sortKey: sortKey
            };
        }
    }

    var values = ObjectValues(map);
    values.sortNumerically("sortKey", false);

    for (var i = 0; i < values.length; i++) {
        innerHTML_donemler += '<li class="li-bubble"><span>' +
            values[i].text + '</span><div class="bubble-action" onclick="removeFromBasket_donem(' + values[i].id + ')"><i class="fas fa-times"></i></div></li>';
    }
    jQuery("#fbasDonemler").html(innerHTML_donemler);
}

function filterBasketBankalar() {
    innerHTML_bankalar = '';
    if (selected.bankalarIds.length > 0) {
        for (var i = 0; i < selected.bankalarIds.length; i++) {
            if (selected.bankalarIds[i] != undefined) {
                innerHTML_bankalar += '<li class="li-bubble"><span>' +
                    mlt_data_bankalar[selected.bankalarIds[i]].TR_ADI +
                    '</span><div class="bubble-action" onclick="removeFromBasket_banka(' + selected.bankalarIds[i] + ')"><i class="fas fa-times"></i></div></li>';
            }
        }
    }
    jQuery("#fbasBankalar").html(innerHTML_bankalar);
}


function revertBasket() {
    closeFilterBasket();
}


function clearMaliTablolar() {
    props_maliTablolar.selectedItems = {};
    setNodes_visual(dx_maliTablolar, props_maliTablolar);
    filterBasketHandler(0, "TEXT");
}

function clearDonemler() {
    var maxYearIndex = selected.donemlerInRange.findMax("YIL");
    var maxYear = selected.donemlerInRange[maxYearIndex].YIL;
    var tempArr = selected.donemlerInRange.filterByKey("YIL", maxYear);
    var maxMonthIndex = tempArr.findMax("AY");
    var key = tempArr[maxMonthIndex].KEY;
    selected.donemlerIds = new Array();
    selected.donemlerIds.push(key);
    filterBasketHandler(4);

}

function clearBankaGruplari() {
    props_bankaGruplari.selectedItems = {};
    setNodes_visual(dx_bankaGruplari, props_bankaGruplari);
    filterBasketHandler(2, "TEXT");

}

function clearBankalar() {
    selected.bankalarIds = new Array();
    dx_bankalar.option('selectedItemKeys', selected.bankalarIds);
    filterBasketHandler(3);
}

function clearAll() {
    selected.birim = 1000;
    selected.TP = false;
    selected.YP = false;
    selected.TOPLAM = false;
    clearDonemler();
    clearMaliTablolar();
    clearBankaGruplari();
    clearBankalar();
}

function createRemoveAllPopup() {
    popupOptions = {
        width: "auto",
        height: "auto",
        contentTemplate: function() {
            var template = $(removeAllDialogTemplate);
            template.find(".dialog-text").text(l("clearFilterMessage"));
            return template;
        },
        showTitle: true,
        title: l("clearFilter"),
        visible: false,
        dragEnabled: false,
        closeOnOutsideClick: true,
        onContentReady: function() {
            $("#removeApply").dxButton({
                text: l("confirm"),
                type: "success",
                onClick: function() {
                    switch (currentRemoveMode) {
                        case 0:
                            clearAll();
                            break;
                        case 1:
                            clearMaliTablolar()
                            break;
                        case 2:
                            clearDonemler();
                            break;
                        case 3:
                            clearBankaGruplari();
                            break;
                        case 4:
                            clearBankalar();
                            break;
                    }
                    removeAllPopup.hide();
                    toastr.success(l("selectedFiltersCleared"));
                }
            });
            $("#removeCancel").dxButton({
                text: l("cancel"),
                onClick: function() {
                    removeAllPopup.hide();
                }
            });
        }
    };

    if (removeAllPopup) {
        $(".popup").remove();
    }
    var popupContainer = $("<div />")
        .addClass("popup")
        .appendTo($("#removeAllPopup"));

    removeAllPopup = popupContainer.dxPopup(popupOptions).dxPopup("instance");


    // popup.show();
}

function refreshFilters() {
    selected.maliTablolar = {};
    selected.maliTablolarArr = new Array();
    selected.donemlerSliderPoints = new Array();
    selected.donemlerInRange = new Array();
    selected.donemlerIds = new Array();
    selected.bankalarIds = new Array();
    selected.bankaGruplariArr = new Array();
    selected.bankaGruplariParams = new Array();
    selected.birim = 1000;
    selected.TP = false;
    selected.YP = false;
    selected.TOPLAM = false;

    selected2.donemlerIds = new Array();
    selected2.bankalarIds = new Array();


    props_maliTablolar.expandedItems = {};
    props_maliTablolar.selectedItems = {};
    props_bankaGruplari.expandedItems = {};
    props_bankaGruplari.selectedItems = {};
    props_bankalar.selectedItems = {};
}

function assignSectionHeaderCounts() {
    var header_maliTablolar = jQuery(".count-label", jQuery("#fbasMaliKayitlar").closest(".filter-section"));
    if (paramCounts.maliTablolar != undefined && paramCounts.maliTablolar > 0) {
        jQuery(header_maliTablolar).html(paramCounts.maliTablolar.toString());
        jQuery(header_maliTablolar).addClass("active");
    } else {
        jQuery(header_maliTablolar).removeClass("active");
    }

    var header_donemler = jQuery(".count-label", jQuery("#fbasDonemler").closest(".filter-section"));
    var header_donemler_mobile = jQuery(".donemler-mobile-title .count");
    if (paramCounts.donemler != undefined && paramCounts.donemler > 0) {
        jQuery(header_donemler).html(paramCounts.donemler.toString());
        jQuery(header_donemler_mobile).html("(" + paramCounts.donemler.toString() + ")");
        jQuery(header_donemler).addClass("active");

    } else {
        jQuery(header_donemler).removeClass("active");
    }

    var header_bankalar = jQuery(".count-label", jQuery("#fbasBankalar").closest(".filter-section"));
    if (paramCounts.bankalar != undefined && paramCounts.bankalar > 0) {
        jQuery(header_bankalar).html(paramCounts.bankalar.toString());
        jQuery(header_bankalar).addClass("active");
    } else {
        jQuery(header_bankalar).removeClass("active");
    }

    var header_bankaGruplari = jQuery(".count-label", jQuery("#fbasBankaGruplari").closest(".filter-section"));
    if (paramCounts.bankaGruplari != undefined && paramCounts.bankaGruplari > 0) {
        jQuery(header_bankaGruplari).html(paramCounts.bankaGruplari.toString());
        jQuery(header_bankaGruplari).addClass("active");
    } else {
        jQuery(header_bankaGruplari).removeClass("active");
    }
}

function showRemoveAllPopup(removeMode) {
    currentRemoveMode = removeMode;
    removeAllPopup.show();
}