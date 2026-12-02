var parametre = {};
var anketPopup;
jQuery(document).ready(function() {
    initialize();
});

function initialize() {
    cacheMaliTablolarData();
    cacheBolgelerData();
    getLanguages();
    showAnketPopup();
    getPublicDashboards().done(function(responseJSON) {
        if (responseJSON.status >= 200 && responseJSON.status < 300) {
            var item = responseJSON.data[0] ?
                responseJSON.data[0].items : [];
            setDashboards(item);

        } else {
            DevExpress.ui.notify(responseJSON.message, "error", 1000);
        }
    });
    setBoxHeight();

    getHomePageCharts().done(function(responseJSON) {
        if (responseJSON.status >= 200 && responseJSON.status < 300) {
            if (responseJSON.data[0] != undefined) {
                var item = responseJSON.data[0].items;
                var obj = fillMaliTablo(item);
                if (obj.donemIds.length > 0 || obj.bankIds.length > 0) {
                    getParameters(obj.donemIds, obj.bankIds).done(function(responseJSON) {
                        fillDataMaliTablolar(responseJSON);
                        drawCharts(item);
                    });
                } else {
                    drawCharts(item);
                }
            }

        } else {
            DevExpress.ui.notify(responseJSON.message, "error", 1000);
        }
    });

}

function setBoxHeight() {
    var heights = [];
    heights.push($("#maliTablolarHolder").height());
    heights.push($("#ilVeBolgeHolder").height());
    heights.push($("#kkbHolder").height());
    heights.sort(function(a, b) { return b - a });
    $("#maliTablolarHolder").height(heights[0]);
    $("#ilVeBolgeHolder").height(heights[0]);
    $("#kkbHolder").height(heights[0]);

}

function fillMaliTablo(widgets) {


    var bankIds = [];
    var donemIds = [];

    for (var i = 0; i < widgets.length; i++) {

        var settings = widgets[i]._source.settings;
        if (settings.reportType == "1" || settings.reportType == "2") {

            if (settings.bankas.length > 0) {

                for (var j = 0; j < settings.bankas.length; j++) {

                    if (bankIds.indexOf(settings.bankas[j]) < 0) {

                        bankIds.push(settings.bankas[j]);
                    }
                }
            }

            if (settings.donems.length > 0) {

                for (var j = 0; j < settings.donems.length; j++) {

                    if (donemIds.indexOf(settings.donems[j]) < 0) {

                        donemIds.push(settings.donems[j]);
                    }
                }
            }
        }
    }

    return { "donemIds": donemIds, "bankIds": bankIds };
}

function drawCharts(item) {

    for (var i = 0; i < item.length; i++) {

        var chartSettings = item[i]._source.settings;
        var container = '<div id="chart_' + i + '" style= "background:white;margin-bottom: 1em;">' +
            '<div id= "chart-body-' + i + '" ></div>' +
            '<div id= "chart-header-' + i + '"><h2 class="chart-name"></h2><div class ="chart-description"></div><a class="chart-link"></a>' +
            '</div>';
        $('#chartHolder').append(container);
        var keys = Object.keys(chartSettings);

        var stringyfiedSettings = {};

        for (var j = 0; j < keys.length; j++) {

            if (typeof chartSettings[keys[j]] == "object" || Array.isArray(chartSettings[keys[j]]))
                stringyfiedSettings[keys[j]] = JSON.stringify(chartSettings[keys[j]]);
            else {
                stringyfiedSettings[keys[j]] = chartSettings[keys[j]];
            }
        }

        stringyfiedSettings.chartId = item[i]._source.chartId;

        $.ajax({
            type: 'POST',
            dataType: 'json',
            url: tomcatEndPoint + item[i]._source.chartType + '/' + new Date().getTime(),
            data: stringyfiedSettings,
            async: false,
            complete: function(q) {
                var name;
                var description;
                if (currentLanguage == "en") {

                    name = item[i]._source.nameEn;
                    description = item[i]._source.descriptionEn;
                } else {

                    name = item[i]._source.name;
                    description = item[i]._source.description;
                }
                $('#chart-body-' + i + '').html(q.responseText);
                $('#chart-header-' + i + '').find('.chart-name').text(name);
                $('#chart-header-' + i + '').find('.chart-description').text(description);
                $('#chart-header-' + i + '').find('.chart-link').text(l('gotoDashboard'));
                $('#chart-header-' + i + '').find('.chart-link').click(function() {

                    var index = parseInt($(this).parent().parent().attr("id").split("_")[1]);
                    window.location.replace(tomcatEndPoint + "dashboard/" + item[index]._source.dashboard_id);

                });
                $('#chart-body-' + i + '').find('.birim-text').remove();
                $('#chart' + item[i]._source.chartId).css('float', 'inherit');

            }.bind(this)
        });
    }
    wrapChartHolder();
}

function wrapChartHolder() {
    var isWrapped = jQuery('#chartHolder').attr('isWrapped');
    if (isWrapped == undefined) {
        jQuery('#chartHolder').css({ 'opacity': 0 });
        jQuery('#chartHolder').attr('isWrapped', 1);

        jQuery('#chartHolder').find('div[id^="chart_"]').css({ 'border-radius': '10px', 'padding': '15px' });
        jQuery('#chartHolder').find('div[id^="chart_"]').find('h2.chart-name').css({
            'font-size': '16px',
            'font-weight': 'bold',
            'margin': '15px 0 ',
            'color': '#1f5897'
        });
        jQuery('#chartHolder').find('div[id^="chart_"]').find('.chart-description').css({
            'margin': '2px 0  10px 0'
        });
        jQuery('#chartHolder').find('div[id^="chart_"]').find('.chart-link').css({
            'cursor': 'pointer'
        });

        jQuery('#chartHolder').find('div[id^="chart-body-"]').wrapInner('<div class="chartWrapper" style="display:block; overflow:scroll;"></div>');


        jQuery('#chartHolder').animate({
            opacity: 1
        }, 500);
    }
}

function getLanguages() {
    $("#maliTablolar").text(l("maliTablolar"));
    $("#maliTablolarDesc").html(l("maliTablolarDesc"));

    $("#ilVeBolgeler").text(l("ilVeBolgeler"));
    $("#ilVeBolgelerDesc").html(l("ilVeBolgelerDesc"));

    $("#kkb").text(l("kkb"));
    $("#kkbDesc").html(l("kkbDesc"));

    $("#dashboards").text(l("dashboards"));
}

function setDashboards(item) {
    for (i = 0; i < 19; i++) { //ana sayfadaki rapor sayfası adedi buradadır. item.lenght normade ama biz 18 olarak belirledik
        if (item[i] && item[i]._source) {
            var update = new Date(item[i]._source.date_updated).toLocaleDateString("tr-TR");
            //var html = "<div class='home-content-dashboards'onclick=\"window.location='index.php?/tbb/dashboard/" + item[i]._id + "'\";><div class='dashboards-panel'><div class='home-dashboard-title'>" + item[i]._source.name + "</div><div class='home-dashboard-desc'>" + item[i]._source.description + "</div><div class='home-dashboard-last'>" + l("dashboardEditDate") + ": " + update + "</div></div></div>";
            var html = '<a href="index.php?/tbb/dashboard/' + item[i]._id + '\";><div class="dashboard-list-item"><div class="dashboard-list-icon"><i class="far fa-file-alt"></i></div>' +
                '<div class="dashboard-list-item-header">' +
                (currentLanguage == "en" ? (item[i]._source.nameEn || item[i]._source.name) : item[i]._source.name) +
                '</div>' +
                '<div class="dashboard-list-item-desc">' +
                (currentLanguage == "en" ? (item[i]._source.descriptionEn || item[i]._source.description) : item[i]._source.description) +
                '</div></div></a>';


            jQuery(".dashboard-list").append(html);
        }
    }
    var seeAllDashboards = '<div class="see-all"><a href="index.php?/tbb/publicDashboards/\";>' + l("seeAll") + "&nbsp&nbsp" + '<i class="fas fa-long-arrow-alt-right"></i></a></div>';
    jQuery(".dashboard-list").append(seeAllDashboards);

}

function showAnketPopup() {
    anketPopup = jQuery("#anketPopup").dxPopup({
        width: 500,
        height: 300,
        onTitleRendered: function(e) {
            e.titleElement.css("width", "100%");
            e.titleElement.addClass("anketPopup");
        },
        contentTemplate: function() {
            var content = $("<div />").append(
                $('<p><span> Sayın Kullanıcı, </span></p>'),
                $('<br />'),
                $('<p><span> Bu anket, "TBB Veri Sistemi Programı"na yönelik kullanım ve memnuniyet düzeyini ölçmeyi hedeflemektedir. ' +
                    'Anketi bu çerçevede yanıtlamanızı rica eder, değerli katkılarınız için teşekkür ederiz. </span></p>'),
                $('<br />'),
                $('<p><span> Türkiye Bankalar Birliği </span></p>'),
                $('<hr style="border: 1px black solid;">')
            );
            $($("<div>").addClass("anketPopupToolbar").appendTo(content)).dxToolbar({
                items: [{
                    location: 'before',
                    widget: 'dxButton',
                    options: {
                        text: "Anketi Yanıtla",
                        type: "success",
                        onClick: function() {
                            window.open("http://anket.anketix.com/fs.aspx?surveyid=2f4386216c34f5c9b11b2695db56f9d", "_blank");
                        }
                    }
                }, {
                    location: 'before',
                    widget: 'dxButton',
                    options: {
                        text: "Daha Sonra Hatırlat",
                        type: "normal",
                        onClick: function() {
                            anketPopup.hide();
                            var date = new Date();
                            date.setDate(date.getDate() + 2);
                            localStorage.removeItem("anketPopupTimeout");
                            lsSet("anketPopupTimeout", date.getTime());
                        }
                    }
                }, {
                    location: 'after',
                    widget: 'dxButton',
                    options: {
                        text: "Kapat",
                        type: "danger",
                        onClick: function() {
                            anketPopup.hide();
                            localStorage.removeItem("anketPopupTimeout");
                            lsSet("anketPopupTimeout", -1);
                        }
                    }
                }]
            });
            return content;
        },
        onShown: function(e) {
            $(".dx-overlay-wrapper.dx-popup-wrapper.dx-overlay-modal.dx-overlay-shader").css("z-index", "10050");
        },
        showTitle: true,
        title: "TBB Veri Sistemi Memnuniyeti Anketi",
        visible: false,
        dragEnabled: false,
        closeOnOutsideClick: false,
        showCloseButton: false
    }).dxPopup("instance");
    var temp;
    try {
        temp = lsGet("anketPopupTimeout");
    } catch (e) {}
    if (currentLanguage == "tr") {
        /*jQuery("#anketButton").show();
        jQuery("#anketButton").dxButton({
            stylingMode: "contained",
            text: "TBB Veri Sistemi Memnuniyet Anketi",
            type: "normal",
            onClick: function() {
                window.open("http://anket.anketix.com/fs.aspx?surveyid=2f4386216c34f5c9b11b2695db56f9d", "_blank");
            }
        });
        if (temp == null || (temp <= new Date().getTime() && temp != -1)) {
            anketPopup.show();
        }*/
    }
}