var screenWidth = (jQuery(window).width());
var dashboardNames = [];
var isUserAdmin = null;
var pivotCase = {};
var selectChartValue = {};
jQuery(document).ready(function() {
    if (localStorage.getItem('userId')) {
        if (isUserAdmin === null) {

            getUserAdminStatus(localStorage.getItem('userId')).done(function(responseJSON) {
                if (responseJSON.status >= 200 && responseJSON.status < 300) {

                    isUserAdmin = responseJSON.data[0].items[0]._source.role;
                    getDashboardNames();
                } else {
                    DevExpress.ui.notify(responseJSON.message, "error", 1000);
                }
            });
        } else {
            getDashboardNames();
        }

        $(".btn-addDash").show();
    } else {

        getDashboardNames("");
    }


});


function showResults(type) {
    if (tour) { tour.end(); }
    var hidePopup = true;
    addWidgetType = type;
    if (type == "pivot") {
        hidePopup = showPivotResults(type);
    } else if (type == "piechart") {
        hidePopup = showPieResults(type);
    } else if (type == "donut") {
        hidePopup = showPieResults(type);
    } else if (type == "linechart" || type == "stepline" || type == "spline") {
        hidePopup = showLineResults(type);
    } else if (type == "area" || type == "steparea" || type == "splinareae") {
        hidePopup = showLineResults(type);
    } else if (type == "bar" || type == "column") {
        hidePopup = showLineResults(type);
    } else if (type == "map") {
        hidePopup = showMapResults(type);
    }
    return hidePopup;
}

function showPivotResults(type) {

    birimVal = selected.birim;
    var returnBack = false;
    if (selected.bolgeler.length == 0) {
        toastr.warning(l("selectRegionWarning"));
        returnBack = true;
    }

    if (selected.yillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    if (selected.parametreler.length == 0) {
        toastr.warning(l("selectParameterWarning"));
        returnBack = true;
    }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {
        openResultsPanel(true, false);

        getReport(type);
    }, 100);

    return true;
}

function showPieResults(type) {

    var returnBack = false;
    if (selectChartValue.paramParametreler.length > 1) {
        toastr.warning(l("tooManyParametersError"));
        returnBack = true;
    }
    if (type != "donut") {

        if (selectChartValue.paramBolgeler.length > 1) {
            if (selectChartValue.paramYillar.lengthReal() > 1) {
                toastr.warning(l("tooManyYearError"));
                returnBack = true;
            }
        }

        if (selectChartValue.paramYillar.lengthReal() > 1) {
            if (selectChartValue.paramBolgeler.length > 1) {
                toastr.warning(l("tooManyCityError"));
                returnBack = true;
            }
        }
    }

    if (selected.bolgeler.length == 0) {
        toastr.warning(l("selectRegionWarning"));
        returnBack = true;
    }

    if (selected.yillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    if (selected.parametreler.length == 0) {
        toastr.warning(l("selectParameterWarning"));
        returnBack = true;
    }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {

        getReport(type);
    }, 100);

    return true;

}

function showLineResults(type) {

    var returnBack = false;

    if (selected.bolgeler.length == 0) {
        toastr.warning(l("selectRegionWarning"));
        returnBack = true;
    }

    if (selected.yillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    if (selected.parametreler.length == 0) {
        toastr.warning(l("selectParameterWarning"));
        returnBack = true;
    }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {

        getReport(type);
    }, 100);

    return true;

}

function showMapResults(type) {

    var returnBack = false;

    if (selected.bolgeler.length == 0) {
        toastr.warning(l("selectRegionWarning"));
        returnBack = true;
    }

    if (selected.yillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    if (selected.parametreler.length == 0) {
        toastr.warning(l("selectParameterWarning"));
        returnBack = true;
    }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {

        getReport(type);
    }, 100);

    return true;

}

function getReport(type) {
    var yillar, bolgeler, parametreler, ranges = [];
    if (type != "pivot") {
        yillar = selectChartValue.paramYillar;
        bolgeler = selectChartValue.paramBolgeler;
        parametreler = [selectChartValue.paramParametreler];
        ranges = selectChartValue.ranges;
    } else {
        yillar = selected.yillar;
        bolgeler = selected.bolgeler;
        parametreler = selected.parametreler;

    	getSystemParam("PIVOT_CELL_SIZE").done(function(responseJSON) {
            if (responseJSON.status >= 200 && responseJSON.status < 300) {
            	
                limit = parseInt(responseJSON.data[0].value);
                if (yillar.length * bolgeler.length * parametreler.length > limit) {

            toastr.warning(l("exceedLimit"));
            fpLoaderOff();
            closeResults();
            return;
        }
                
            } else {
    	        DevExpress.ui.notify(responseJSON.message, "error", 1000);
    	    }
    	
    	});
        
    }

    var paramsExpanded = parametreler.expandArrayWithKey("param");

    var data = {
        'donems': JSON.stringify(yillar),
        'bankas': JSON.stringify(bolgeler),
        'tablos': JSON.stringify(paramsExpanded),
        'grups': JSON.stringify([]),
        'ranges': JSON.stringify(ranges),
        'kkb_terms': JSON.stringify([]),
        // 'olcum': selectChartValue.olcum,
        'chartId': 3,
        'reportType': 3,
        'birimVal': birimVal,
        'pivotIndex': 0,
        'decimal': selected.decimal,
        'selected': JSON.stringify({
            TP: true,
            YP: false,
            TOPLAM: false
        })
    };

    $.ajax({
        type: 'POST',
        dataType: 'json',
        url: tomcatEndPoint + type + '/' + new Date().getTime(),
        data: data,
        complete: function(q) {

            if (type == "pivot") {
                $('#pivotContainer').html(q.responseText);
            } else {
                $('#resultsChart').html(q.responseText);
                jQuery("#resultChart").addClass("active");
            }
        }
    });

}


function createChartPopup() {
    var chartSettings = $("#popup").dxPopup({
        title: l("chartSettings"),
        visible: true,
        showCloseButton: true,
        width: isMobile() ? getScreenW() : function() { return $(window).width() * 0.4; },
        height: isMobile() ? '100vh' : 'auto',
        contentTemplate: function(e) {

            var chartNames = [{
                "KEY": "linechart",
                "VALUE": l("lineVariants")
            }, {
                "KEY": "area",
                "VALUE": l("areaVariants")
            }, {
                "KEY": "bar",
                "VALUE": l("barVariants")
            }, {
                "KEY": "piechart",
                "VALUE": l("piechart")
            }, {
                "KEY": "donut",
                "VALUE": l("donut")
            }, {
                "KEY": "map",
                "VALUE": l("map")
            }];

            var formData = ssGet("bolgeChartSettings");

            var bolgeler = [],
                parametreler = [];
            for (var i = 0; i < selected.bolgeler.length; i++) {
                bolgeler.push(blg_data_bolgeler[selected.bolgeler[i]]);
            }
            for (var i = 0; i < selected.parametreler.length; i++) {
                parametreler.push(blg_data_parametreler_distinct_by_params[selected.parametreler[i]]);
            }


            var formElement = jQuery("<div id='chartSettingsForm'>");
            e.append(formElement);
            var chartSettingsForm = formElement.dxForm({
                labelLocation: "left",
                items: [{
                        dataField: "parametreler",
                        label: { text: l("parameters") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: parametreler,
                            displayExpr: "PARAMETRE",
                            valueExpr: "PARAMETRE_UK",
                            width: "300px",
                            searchEnabled: true
                        },
                        validationRules: [{
                            type: "required",
                            message: l("parameterRequired")
                        }]
                    },
                    {
                        dataField: "bolgeler",
                        label: { text: l("regions") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: bolgeler,
                            multiline: true,
                            height: "100px",
                            displayExpr: "TR_ADI",
                            valueExpr: "KEY",
                            width: "300px",
                            showSelectionControls: true,
                            searchEnabled: true,
                            onSelectionChanged: function(e) {
                                if (e.component.field()[0].value) {
                                    e.component.field()[0].value = null;
                                    e.component.close();
                                }
                            }
                        },
                        validationRules: [{
                            type: "required",
                            message: l("regionRequired")
                        }]
                    },
                    {
                        dataField: "yillar",
                        label: { text: l("period") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: selected.yillar,
                            multiline: true,
                            height: "100px",
                            width: "300px",
                            showSelectionControls: true,
                            searchEnabled: true,
                            onSelectionChanged: function(e) {
                                if (e.component.field()[0].value) {
                                    e.component.field()[0].value = null;
                                    e.component.close();
                                }
                            }
                        },
                        validationRules: [{
                            type: "required",
                            message: l("periodRequired")
                        }]
                    },
                    /* {
                                            dataField: "ranges",
                                            label: { text: l("colorScale") },
                                            editorType: "dxTagBox",
                                            editorOptions: {
                                                width: "300px",
                                                acceptCustomValue: true
                                            }
                                        },*/
                    {
                        dataField: "type",
                        label: { text: l("chartType") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: chartNames,
                            displayExpr: "VALUE",
                            valueExpr: "KEY",
                            width: "300px"
                        },
                        validationRules: [{
                            type: "required",
                            message: l("chartTypeRequired")
                        }]
                    },
                    {
                        itemType: "button",
                        horizontalAlignment: "left",
                        buttonOptions: {
                            text: l("save"),
                            type: "success",
                            useSubmitBehavior: false,
                            onClick: function(e) {
                                var validation = chartSettingsForm.validate();
                                if (validation.isValid) {
                                    var formData = chartSettingsForm.option("formData");
                                    selectChartValue.paramParametreler = formData.parametreler;
                                    selectChartValue.paramBolgeler = formData.bolgeler;
                                    selectChartValue.paramYillar = formData.yillar;
                                    selectChartValue.type = formData.type;
                                    selectChartValue.ranges = formData.ranges;
                                    if (showResults(selectChartValue.type)) {
                                        chartSettings.hide();
                                    }
                                }
                            }
                        }
                    }
                ],
                onFieldDataChanged: function(e) {
                    ssSet("bolgeChartSettings", e.component.option("formData"));
                }
            }).dxForm("instance");
            if (formData) {
                chartSettingsForm.option("formData", formData);
            }
        },
    }).dxPopup("instance");
}


function activeToggle(element, index, callback) {
    pivotCase.single = false;
    eventHost.fire("pivotTabChangedEvent", index);
    jQuery(".toggle-selector").css("display", "block");
    jQuery(".toggle-fire", jQuery(element)).removeClass("active");
    jQuery(jQuery(".toggle-fire", jQuery(element)).get(index)).addClass("active");
    jQuery(".toggle-content", jQuery(element)).removeClass("active");
    jQuery(jQuery(".toggle-content", jQuery(element)).get(index)).addClass("active");
}

function showOnlyOneToggle(element, index) {
    pivotCase.single = true;
    pivotCase.singleId = index;
    eventHost.fire("pivotTabChangedEvent", index);
    jQuery(".toggle-selector").css("display", "none");
    jQuery(".toggle-content", jQuery(element)).removeClass("active");
    jQuery(jQuery(".toggle-content", jQuery(element)).get(index)).addClass("active");
}

function getDashboardNames(id) {

    //Kullanıcı admin ise hepsi değil ise sadece kendi dashbord'ları görüntülenecek
    if (id && id == "") {

        return;
    }

    /*Test Data */
    var uid = localStorage.getItem("userId");
    var isAdmin = isUserAdmin;
    /*Test Data */

    if (!uid) {

        return;
    }

    getUserDashboards(uid, isAdmin).done(function(responseJSON) {
        if (responseJSON.status >= 200 && responseJSON.status < 300) {
            var data = responseJSON.data;
            for (var i = 0; data[0] && i < data[0].items.length; i++) {

                dashboardNames.push({ "id": data[0].items[i]._id, "name": data[0].items[i]._source.name });
            }
        } else {
            DevExpress.ui.notify(responseJSON.message, "error", 1000);
        }
    });
}



function closeResults() {
    jQuery("#exportData").removeClass("active");
    jQuery("#exportData2").removeClass("active");
    $("#pivotBanka3").dxPivotGrid("instance").getFieldChooserPopup().hide();
    jQuery("body").removeClass("body-add-for-resultspanel");
    localStorage.removeItem("3" + "-pivotgrid-storing");

}

function closeChart() {
    jQuery('#resultsChart').innerHTML = "";
    jQuery('#resultChart').removeClass('active');
    // activeToggle("#exportData", 0);

}

function openResultsPanel(showChart1, showChart2) {
    jQuery("#exportData").addClass("active");
    jQuery("body").addClass("body-add-for-resultspanel");
    if (showChart1 == true && showChart2 == true) {
        activeToggle("#exportData", 0);
    } else if (showChart1) {
        showOnlyOneToggle("#exportData", 0);
    } else {
        showOnlyOneToggle("#exportData", 1);
    }
}