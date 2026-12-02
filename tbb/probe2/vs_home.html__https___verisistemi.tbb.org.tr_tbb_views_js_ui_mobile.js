jQuery(document).ready(function() {

    // if(!isMobile()){
    //     return false;
    // }

    $(".mobile-menu-icon").click(function() {
        $(".mobile-menu").addClass("active");
    });

    $(".right-menu-icon").click(function() {
        $(".right-menu").addClass("active");
    });

    $(".mobile-menu-close").click(function() {
        $(".mobile-menu").removeClass("active");
        $(".right-menu").removeClass("active");
    });


    $(".expand-filter-panel-node-btn, .filter-panel-node .header-text").click(function() {
        var container = jQuery(this).closest(".filter-panel-node");
        if (jQuery(container).hasClass("mobile-active")) {
            jQuery(container).removeClass("mobile-active");
            return false;
        } else {
            jQuery(".filter-panel-node.mobile-active").removeClass("mobile-active");
            jQuery(container).addClass("mobile-active");
        }

        var nodeName = jQuery(container).attr("data-name");

        if (nodeName != undefined) {
            try {
                mobileRefreshNodes(nodeName);
            } catch (error) {}
        }
    });
});

function isMobile() {
    if (navigator.userAgent.match(/Android/i) ||
        navigator.userAgent.match(/webOS/i) ||
        navigator.userAgent.match(/iPhone/i) ||
        navigator.userAgent.match(/iPad/i) ||
        navigator.userAgent.match(/iPod/i) ||
        navigator.userAgent.match(/BlackBerry/i) ||
        navigator.userAgent.match(/Windows Phone/i)
    ) {
        return true;
    } else if (window.innerWidth <= 800 && window.innerHeight <= 600) {
        return true;
    } else {
        return false;
    }
}

function getScreenW() {
    return parseInt(jQuery(window).width());
}