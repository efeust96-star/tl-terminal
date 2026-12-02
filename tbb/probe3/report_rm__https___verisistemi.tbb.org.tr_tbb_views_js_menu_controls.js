
jQuery(document).ready(function(){
    var currentMenu = localStorage.getItem("selected_menu");
    if(currentMenu == undefined){
        currentMenu = 0;
    }
    jQuery(".header-menu li").removeClass("active");
    jQuery(jQuery(".header-menu li").get(currentMenu)).addClass("active");

    jQuery(".header-menu li").click(function(){
        var index = jQuery(this).index();
        localStorage.setItem("selected_menu", index);
    });
    
});

function refreshNavMenu(){
    var currentMenu = localStorage.getItem("selected_menu");
    if(currentMenu == undefined){
        currentMenu = 0;
    }
    jQuery(".header-menu li").removeClass("active");
    jQuery(jQuery(".header-menu li").get(currentMenu)).addClass("active");

    jQuery(".header-menu li").click(function(){
        var index = jQuery(this).index();
        localStorage.setItem("selected_menu", index);
    });
}



