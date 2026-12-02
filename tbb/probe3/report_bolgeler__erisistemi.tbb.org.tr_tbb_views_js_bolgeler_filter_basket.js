var dxBirimSelector, dxTPSelector, dxYPSelector, dxToplamSelector, removeAllPopup;

var removeAllDialogTemplate = "<div class='dialog-text-container'>" +
    "<span class='dialog-text'></span>" +
    "<div class='dialog-operations'> <div id='removeApply'></div> <div id='removeCancel'></div> </div> " +
    "</div>";

var currentRemoveMode = 0;


jQuery(document).ready(function() {
    createRemoveAllPopup();

    selected.decimal = ".";
    if (lsGet('blg_selected') != null) {
        if (lsGet('blg_selected').decimal == undefined) {
            lsSet("blg_selected", selected);
        } else {
            selected.decimal = lsGet('blg_selected').decimal;
        }
    } else {
        lsSet("blg_selected", selected);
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
            filterBasketBolgeVeIller();
            paramCounts.bolgeler = selected.bolgeler.length;
            break;
        case 1:
            filterBasketYillar();
            paramCounts.yillar = selected.yillar.length;
            break;
        case 2:
            filterBasketParametreler();
            paramCounts.parametreler = selected.parametreler.length;
            break;
    }

    assignSectionHeaderCounts();
    openFilterBasket();
}

function createBirimSelector() {
    selected.birim == undefined ? selected.birim = 1 : selected.birim = selected.birim;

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
            lsSet("blg_selected", selected);
            if (e.value == ".") {
                dxBirimSelector.option("dataSource", dotDecimal);
            } else {
                dxBirimSelector.option("dataSource", commaDecimal);
            }
        }
    }).dxSelectBox("instance");

    dxBirimSelector = $("#fbasBirimler").dxSelectBox({
        dataSource: lsGet('blg_selected').decimal == "." ? dotDecimal : commaDecimal,
        value: selected.birim,
        valueExpr: "value",
        displayExpr: "text",
        onValueChanged: function(e) {
            selected.birim = e.value;
            lsSet("blg_selected", selected);
        }
    }).dxSelectBox("instance");
}

function createDegerSelector() {

    selected.TP == undefined ? selected.TP = false : selected.TP = selected.TP;
    selected.YP == undefined ? selected.YP = false : selected.YP = selected.YP;
    selected.TOPLAM == undefined ? selected.TOPLAM = false : selected.TOPLAM = selected.TOPLAM;
    dxTPSelector = $("#fbasDegerlerTP").dxCheckBox({
        text: l("TP"),
        value: selected.TP,
        onValueChanged: function(e) {
            selected.TP = e.value;
            lsSet("blg_selected", selected);
        }
    }).dxCheckBox("instance");
    $("#fbasDegerlerYP").dxCheckBox({
        text: l("YP"),
        value: selected.YP,
        onValueChanged: function(e) {
            selected.YP = e.value;
            lsSet("blg_selected", selected);
        }
    }).dxCheckBox("instance");
    $("#fbasDegerlerToplam").dxCheckBox({
        text: l("total"),
        value: selected.TOPLAM,
        onValueChanged: function(e) {
            selected.TOPLAM = e.value;
            lsSet("blg_selected", selected);
        }
    }).dxCheckBox("instance");
}

function filterBasketBolgeVeIller() {
    innerHTML_donemler = '';
    for (var i = 0; i < selected.bolgeler.length; i++) {
        if (selected.bolgeler[i] != undefined) {
            innerHTML_donemler += '<li class="li-bubble"><span>' +
                blg_data_bolgeler[selected.bolgeler[i]].TR_ADI +
                '</span><div class="bubble-action" onclick="removeFromBolgeVeIller(' + selected.bolgeler[i] + ')"><i class="fas fa-times"></i></div></li>';
        }
    }
    jQuery("#fbasBolgeVeIller").html(innerHTML_donemler);
}

function filterBasketYillar() {
    innerHTML_yillar = '';
    if (selected.yillar.length > 0) {
        for (var i = 0; i < selected.yillar.length; i++) {
            if (selected.yillar[i] != undefined) {
                innerHTML_yillar += '<li class="li-bubble"><span>' +
                    selected.yillar[i] +
                    '</span><div class="bubble-action" onclick="removeFromYillar(' + selected.yillar[i] + ')"><i class="fas fa-times"></i></div></li>';
            }
        }
    }
    jQuery("#fbasYillar").html(innerHTML_yillar);
}

function filterBasketParametreler() {
    innerHTML_parametreler = '';
    for (var i = 0; i < selected.parametreler.length; i++) {
        if (selected.parametreler[i] != undefined) {
            innerHTML_parametreler += '<li class="li-bubble"><span>' +
                blg_data_parametreler_distinct_by_params[selected.parametreler[i]].PARAMETRE +
                '</span><div class="bubble-action" onclick="removeFromParametreler(' + selected.parametreler[i] + ')"><i class="fas fa-times"></i></div></li>';
        }
    }
    jQuery("#fbasParametreler").html(innerHTML_parametreler);
}


function revertBasket() {
    closeFilterBasket();
}



function clearBolgeler() {
    selected.bolgeler = new Array();
    objBolgeler.dx_element.option('selectedItemKeys', selected.bolgeler);
    filterBasketHandler(0);
    lsSet('blg_selected', selected);
}

function clearYillar() {
    selected.yillar = new Array();
    objYillar.dx_element.option('selectedItemKeys', selected.yillar);
    filterBasketHandler(1);
    lsSet('blg_selected', selected);
}

function clearParametreler() {
    selected.parametreler = new Array();
    objParametreler.dx_element.option('selectedItemKeys', selected.parametreler);
    filterBasketHandler(2);
    lsSet('blg_selected', selected);
}

function clearAll() {
    selected.birim = 1;
    selected.TP = false;
    selected.YP = false;
    selected.TOPLAM = false;
    clearBolgeler();
    clearYillar();
    clearParametreler();
    lsSet('blg_selected', selected);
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
                            clearBolgeler()
                            break;
                        case 2:
                            clearYillar();
                            break;
                        case 3:
                            clearParametreler();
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
    selected.birim = 1;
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
    var header_bolgeVeIller = jQuery(".count-label", jQuery("#fbasBolgeVeIller").closest(".filter-section"));
    if (paramCounts.bolgeler != undefined && paramCounts.bolgeler > 0) {
        jQuery(header_bolgeVeIller).html(paramCounts.bolgeler.toString());
        jQuery(header_bolgeVeIller).addClass("active");
    } else {
        jQuery(header_bolgeVeIller).removeClass("active");
    }

    var header_yillar = jQuery(".count-label", jQuery("#fbasYillar").closest(".filter-section"));
    if (paramCounts.yillar != undefined && paramCounts.yillar > 0) {
        jQuery(header_yillar).html(paramCounts.yillar.toString());
        jQuery(header_yillar).addClass("active");
    } else {
        jQuery(header_yillar).removeClass("active");
    }

    var header_parametreler = jQuery(".count-label", jQuery("#fbasParametreler").closest(".filter-section"));
    if (paramCounts.parametreler != undefined && paramCounts.parametreler > 0) {
        jQuery(header_parametreler).html(paramCounts.parametreler.toString());
        jQuery(header_parametreler).addClass("active");
    } else {
        jQuery(header_parametreler).removeClass("active");
    }
}

function showRemoveAllPopup(removeMode) {
    currentRemoveMode = removeMode;
    removeAllPopup.show();
}


function removeFromBolgeVeIller(key) {
    selected.bolgeler.remove(key);
    filterBasketHandler(0);
    objBolgeler.removeFromList(key);
}

function removeFromYillar(key) {
    selected.yillar.remove(key);
    filterBasketHandler(1);
    objYillar.removeFromList(key);
}

function removeFromParametreler(key) {
    selected.parametreler.remove(key);
    filterBasketHandler(2);
    objParametreler.removeFromList(key);
}