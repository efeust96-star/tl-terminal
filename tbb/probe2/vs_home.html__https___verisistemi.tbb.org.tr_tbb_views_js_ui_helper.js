jQuery(document).ready(function() {

    jQuery(".filter-panel-node").click(function() {
        jQuery(".filter-panel-node").removeClass("active");
        jQuery(this).addClass("active");
    });

    jQuery(".section-header").click(function() {
        (jQuery(this).closest('.filter-section').hasClass("expand")) ? jQuery(this).closest('.filter-section').removeClass("expand"): jQuery(this).closest('.filter-section').addClass("expand");
    });

});


jQuery(window).scroll(function() {

    var currentScroll = jQuery("body").scrollTop();
    if (currentScroll > 0) {
        jQuery(".tbb-header").addClass("scrolled");
    } else {
        jQuery(".tbb-header").removeClass("scrolled");
    }

    if (isMobile()) {
        var headerBottom = $(".container-fluid.menu-border")[0].getBoundingClientRect().bottom;

        if ($(".up-me-bro").length == 0) {
            if (currentScroll > headerBottom) {
                $(".mobile-placeholder-top").addClass("active");
            } else {
                $(".mobile-placeholder-top").removeClass("active");
            }
        }


        $(".up-me-bro").each(function() {
            var broTop = $(this)[0].getBoundingClientRect().top;
            if (currentScroll > broTop) {
                $(this).addClass("active");
                $(this).addClass("active-see");
            }
            if (currentScroll < headerBottom) {
                $(this).removeClass("active");
                $(this).removeClass("active-see");
            }
        });
    }
});

function loaderOnFilterPanel(elementId) {
    var container = jQuery(elementId).closest(".filter-panel-node");
    var loaderDiv = jQuery(".ajax-loader", jQuery(container));
    var ajaxContent = jQuery(".ajax-content", jQuery(container));

    jQuery(loaderDiv).addClass("active");
    jQuery(ajaxContent).addClass("zero-opa");
}

function loaderOffFilterPanel(elementId) {
    var container = jQuery(elementId).closest(".filter-panel-node");
    var loaderDiv = jQuery(".ajax-loader", jQuery(container));
    var ajaxContent = jQuery(".ajax-content", jQuery(container));

    jQuery(loaderDiv).removeClass("active");
    jQuery(ajaxContent).removeClass("zero-opa");
}


function pivotExpandAll(element) {
    var container = jQuery(element).closest(".pivot-container");
    if (!jQuery(element).hasClass("used")) {
        var elementsCount = jQuery(".dx-pivotgrid-expanded", jQuery(container)).length;
        for (var i = 0; i < elementsCount; i++) {
            jQuery(".dx-pivotgrid-expanded", jQuery(container)).get(i).click();
        }
        jQuery(element).addClass("used");
    } else {
        var elementsCount = jQuery(".dx-pivotgrid-collapsed", jQuery(container)).length;
        for (var i = 0; i < elementsCount; i++) {
            jQuery(".dx-pivotgrid-collapsed", jQuery(container)).get(i).click();
        }
        jQuery(element).removeClass("used");
    }
}

function fixBirimText(chartName, decimalSign) {
    var birimTextElement = $(".birim-text-value", $(chartName).closest(".chart-container"));
    var birimText = $(birimTextElement).html();
    numbro.setLanguage(decimalSign == ',' ? "dt-DT" : "cm-CM");
    birimText = numbro(parseInt(birimText)).format({ thousandSeparated: true, mantissa: 0 });
    $(birimTextElement).html(birimText);
}

function fixBirimText2(chartName, decimalSign) {
    var birimTextElement = $(".birim-text-value", $(chartName).closest(".pivot-container"));
    var birimText = $(birimTextElement).html();
    numbro.setLanguage(decimalSign == ',' ? "dt-DT" : "cm-CM");
    birimText = numbro(parseInt(birimText)).format({ thousandSeparated: true, mantissa: 0 });
    $(birimTextElement).html(birimText);
}

function openFilterBasket(fromMobileBtn) {
    if (!isMobile() || fromMobileBtn) {
        jQuery(".filter-basket").addClass("active");
        jQuery(".filter-panel").addClass("left");
        jQuery(".tbb-content").addClass("left");
        jQuery(".filter-btn").removeClass("can-open");
        jQuery(".header-wrapper").addClass("left");

        try {
            reRenderRangeSelector();
            setTimeout(fillDonemlerSelector(), 400);
        } catch (error) {}

        if (isMobile()) {
            jQuery("body").scrollTop(0);
            $(".mobile-placeholder-top").removeClass("active");
            jQuery("body").css("overflow", "hidden");
        }
    }
}

function closeFilterBasket(fromMobileBtn) {
    if (!isMobile() || fromMobileBtn) {
        jQuery(".filter-basket").removeClass("active");
        jQuery(".filter-panel").removeClass("left");
        jQuery(".tbb-content").removeClass("left");
        jQuery(".filter-btn").addClass("can-open");
        jQuery(".header-wrapper").removeClass("left");
        try {
            reRenderRangeSelector();
            setTimeout(fillDonemlerSelector(), 400);
        } catch (error) {}
        if (isMobile()) {
            jQuery("body").css("overflow", "auto");
        }
    }
}




function handleFilterBtn(e) {
    if (jQuery(e).hasClass("can-open")) {
        openFilterBasket(true);
    } else {
        closeFilterBasket(true);
    }
}


function scrollWithAnim(scroll, callback) {
    var body = $("html, body");
    body.stop().animate({ scrollTop: scroll }, 500, 'swing', function() {
        if (callback) {
            try {
                callback();
            } catch (error) {

            }
        }
    });
}