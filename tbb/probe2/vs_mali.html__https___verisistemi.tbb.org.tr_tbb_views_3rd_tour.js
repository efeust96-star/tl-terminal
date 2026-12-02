var mali_tour = new Tour({
    steps: [{
            element: "#tour-step-1",
            placement: "auto",
            backdropPadding: 5,
            content: l("maliStep-1"),
            template: "<div class='popover tour'>" +
                "<div class='arrow'></div>" +
                "<h3 class='popover-title'></h3>" +
                "<div class='popover-content'></div>" +
                "<div class='popover-navigation'>" +
                "    <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>" +
                "    <span data-role='separator'>|</span>" +
                "    <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "    <button onclick='closeTour(\"mali\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "</div>	" +
                "</div>"
        },
        {
            element: "#tour-step-2",
            placement: "auto",
            backdropPadding: 5,
            content: l("maliStep-2"),
            template: "<div class='popover tour'>" +
                "<div class='arrow'></div>" +
                "<h3 class='popover-title'></h3>" +
                "<div class='popover-content'></div>" +
                "<div class='popover-navigation'>" +
                "<button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>" +
                "<span data-role='separator'>|</span>" +
                "<button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "<button onclick='closeTour(\"mali\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "</div>	" +
                "</div>"
        },
        {
            element: "#tour-step-3",
            placement: "auto",
            backdropPadding: 5,
            content: l("maliStep-3"),
            template: "<div class='popover tour'>" +
                "   <div class='arrow'></div>" +
                "   <h3 class='popover-title'></h3>" +
                "   <div class='popover-content'></div>" +
                "   <div class='popover-navigation'>" +
                "       <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>" +
                "       <span data-role='separator'>|</span>" +
                "       <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "       <button onclick='closeTour(\"mali\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "   </div>	" +
                " </div>"
        },
        {
            element: "#tour-step-4",
            placement: "auto",
            backdropPadding: 5,
            content: l("maliStep-4"),
            template: "<div class='popover tour'>                                                                     " +
                "   <div class='arrow'></div>                                                                              " +
                "   <h3 class='popover-title'></h3>                                                                        " +
                "   <div class='popover-content'></div>                                                                    " +
                "   <div class='popover-navigation'>                                                                       " +
                "       <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>                          " +
                "       <span data-role='separator'>|</span>                                                               " +
                "       <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>                         " +
                "       <button onclick='closeTour(\"mali\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "   </div>		" +
                "  </div>"
        },
        {
            element: "#tour-step-5",
            placement: "left",
            backdropPadding: 5,
            content: l("maliStep-5"),
            template: "<div class='popover tour'>                                                                     " +
                "    <div class='arrow'></div>                                                                              " +
                "    <h3 class='popover-title'></h3>                                                                        " +
                "    <div class='popover-content'></div>                                                                    " +
                "    <div class='popover-navigation'>                                                                       " +
                "        <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>                          " +
                "        <span data-role='separator'>|</span>                                                               " +
                "        <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>                         " +
                "        <button onclick='closeTour(\"mali\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "    </div>			" +
                "  </div>"
        },
        {
            element: "#tour-step-6",
            placement: "auto",
            backdropPadding: 5,
            content: l("maliStep-6"),
            template: "<div class='popover tour'>																			" +
                "  <div class='arrow'></div>                                                                                   " +
                "  <h3 class='popover-title'></h3>                                                                             " +
                "  <div class='popover-content'></div>                                                                         " +
                "  <div class='popover-navigation'>                                                                            " +
                "      <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>                               " +
                "      <span data-role='separator'>|</span>                                                                    " +
                "      <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>                              " +
                "      <button onclick='closeTour(\"mali\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>     " +
                "  </div>						                                                                                " +
                "</div>"
        }
    ],
    animation: true,
    backdrop: true,
    storage: false,
    smartPlacement: true,

});

var blg_tour = new Tour({
    steps: [{
            element: "#tour-step-1",
            placement: "auto",
            backdropPadding: 5,
            content: l("blgStep-1"),
            template: "<div class='popover tour'>                                             " +
                "  <div class='arrow'></div>                                                     " +
                "  <h3 class='popover-title'></h3>                                               " +
                "  <div class='popover-content'></div>                                           " +
                "  <div class='popover-navigation'>                                              " +
                "      <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "      <span data-role='separator'>|</span>                                      " +
                "      <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "      <button onclick='closeTour(\"blg\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "  </div>		" +
                "</div>"
        },
        {
            element: "#tour-step-2",
            placement: "auto",
            backdropPadding: 5,
            content: l("blgStep-2"),
            template: "<div class='popover tour'>                                            " +
                "   <div class='arrow'></div>                                                     " +
                "   <h3 class='popover-title'></h3>                                               " +
                "   <div class='popover-content'></div>                                           " +
                "   <div class='popover-navigation'>                                              " +
                "       <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "       <span data-role='separator'>|</span>                                      " +
                "       <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "       <button onclick='closeTour(\"blg\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "   </div>						    " +
                " </div>"
        },
        {
            element: "#tour-step-3",
            placement: "auto",
            backdropPadding: 5,
            content: l("blgStep-3"),
            template: "<div class='popover tour'>                                             " +
                "  <div class='arrow'></div>                                                     " +
                "  <h3 class='popover-title'></h3>                                               " +
                "  <div class='popover-content'></div>                                           " +
                "  <div class='popover-navigation'>                                              " +
                "      <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "      <span data-role='separator'>|</span>                                      " +
                "      <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "      <button onclick='closeTour(\"blg\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "  </div>		" +
                "</div>"
        },
        {
            element: "#tour-step-4",
            placement: "left",
            backdropPadding: 5,
            content: l("blgStep-4"),
            template: "<div class='popover tour'>                                             " +
                "  <div class='arrow'></div>                                                     " +
                "  <h3 class='popover-title'></h3>                                               " +
                "  <div class='popover-content'></div>                                           " +
                "  <div class='popover-navigation'>                                              " +
                "      <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "      <span data-role='separator'>|</span>                                      " +
                "      <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "      <button onclick='closeTour(\"blg\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "  </div>	" +
                "</div>"
        },
        {
            element: "#tour-step-5",
            placement: "auto",
            backdropPadding: 5,
            content: l("blgStep-5"),
            template: "<div class='popover tour'>                                             " +
                "   <div class='arrow'></div>                                                     " +
                "   <h3 class='popover-title'></h3>                                               " +
                "   <div class='popover-content'></div>                                           " +
                "   <div class='popover-navigation'>                                              " +
                "       <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "       <span data-role='separator'>|</span>                                      " +
                "       <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "       <button onclick='closeTour(\"blg\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "   </div>	" +
                " </div>"
        }
    ],
    animation: true,
    backdrop: true,
    storage: false,
    smartPlacement: true,

});

var kkb_tour = new Tour({
    steps: [{
            element: "#tour-step-1",
            placement: "auto",
            backdropPadding: 5,
            content: l("kbbStep-1"),
            template: "<div class='popover tour'>                                            " +
                "  <div class='arrow'></div>                                                     " +
                "  <h3 class='popover-title'></h3>                                               " +
                "  <div class='popover-content'></div>                                           " +
                "  <div class='popover-navigation'>                                              " +
                "      <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "      <span data-role='separator'>|</span>                                      " +
                "      <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "      <button onclick='closeTour(\"kkb\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "  </div>				" +
                "</div>"
        },
        {
            element: "#tour-step-2",
            placement: "auto",
            backdropPadding: 5,
            content: l("kbbStep-2"),
            template: "<div class='popover tour'>                                             " +
                "   <div class='arrow'></div>                                                     " +
                "   <h3 class='popover-title'></h3>                                               " +
                "   <div class='popover-content'></div>                                           " +
                "   <div class='popover-navigation'>                                              " +
                "       <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "       <span data-role='separator'>|</span>                                      " +
                "       <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "       <button onclick='closeTour(\"kkb\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "   </div>			" +
                " </div>"
        },
        {
            element: "#tour-step-3",
            placement: "auto",
            backdropPadding: 5,
            content: l("kbbStep-3"),
            template: "<div class='popover tour'>                                             " +
                "    <div class='arrow'></div>                                                     " +
                "    <h3 class='popover-title'></h3>                                               " +
                "    <div class='popover-content'></div>                                           " +
                "    <div class='popover-navigation'>                                              " +
                "        <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "        <span data-role='separator'>|</span>                                      " +
                "        <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "        <button onclick='closeTour(\"kkb\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "    </div>	" +
                "  </div>"
        },
        {
            element: "#tour-step-4",
            placement: "left",
            backdropPadding: 5,
            content: l("kbbStep-4"),
            template: "<div class='popover tour'>                                            " +
                "   <div class='arrow'></div>                                                     " +
                "   <h3 class='popover-title'></h3>                                               " +
                "   <div class='popover-content'></div>                                           " +
                "   <div class='popover-navigation'>                                              " +
                "       <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "       <span data-role='separator'>|</span>                                      " +
                "       <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "       <button onclick='closeTour(\"kkb\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "   </div>	" +
                " </div>"
        },
        {
            element: "#tour-step-5",
            placement: "auto",
            backdropPadding: 5,
            content: l("kbbStep-5"),
            template: "<div class='popover tour'>                                             " +
                "<div class='arrow'></div>                                                     " +
                "<h3 class='popover-title'></h3>                                               " +
                "<div class='popover-content'></div>                                           " +
                "<div class='popover-navigation'>                                              " +
                "<button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "<span data-role='separator'>|</span>                                      " +
                "<button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "<button onclick='closeTour(\"kkb\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "</div>						    " +
                "</div>"
        }
    ],
    animation: true,
    backdrop: true,
    storage: false,
    smartPlacement: true,

});

var field_chooser_tour = new Tour({

    steps: [{
            element: "#tourstep-0",
            placement: "left",
            smartPlacement: true,
            content: l("fieldChooserStep-0"),
            template: "<div class='popover tour'>                                                             " +
                "    <div class='arrow'></div>                                                     " +
                "    <h3 class='popover-title'></h3>                                               " +
                "    <div class='popover-content'></div>                                           " +
                "    <div class='popover-navigation'>                                              " +
                "        <button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "        <span data-role='separator'>|</span>                                      " +
                "        <button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "        <button onclick='closeTour(\"fieldChooser\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "    </div>						    " +
                "  </div>"
        },
        {
            element: "#tourstep-1",
            placement: "right",
            smartPlacement: true,
            content: l("fieldChooserStep-1"),
            template: "<div class='popover tour'>                                                            " +
                "	<div class='arrow'></div>                                                     " +
                "	<h3 class='popover-title'></h3>                                               " +
                "	<div class='popover-content'></div>                                           " +
                "	<div class='popover-navigation'>                                              " +
                "		<button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "		<span data-role='separator'>|</span>                                      " +
                "		<button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "		<button onclick='closeTour(\"fieldChooser\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "	</div>			" +
                "  </div>"
        },
        {
            element: "#tourstep-2",
            placement: "right",
            smartPlacement: true,
            content: l("fieldChooserStep-2"),
            template: "<div class='popover tour'>                                        " +
                "	<div class='arrow'></div>                                                     " +
                "	<h3 class='popover-title'></h3>                                               " +
                "	<div class='popover-content'></div>                                           " +
                "	<div class='popover-navigation'>                                              " +
                "		<button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "		<span data-role='separator'>|</span>                                      " +
                "		<button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "		<button onclick='closeTour(\"fieldChooser\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "	</div>						    " +
                " </div>"
        },
        {
            element: "#tourstep-3",
            placement: "left",
            content: l("fieldChooserStep-3"),
            template: "<div class='popover tour'>                                        " +
                "	<div class='arrow'></div>                                                     " +
                "	<h3 class='popover-title'></h3>                                               " +
                "	<div class='popover-content'></div>                                           " +
                "	<div class='popover-navigation'>                                              " +
                "		<button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button> " +
                "		<span data-role='separator'>|</span>                                      " +
                "		<button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>" +
                "		<button onclick='closeTour(\"fieldChooser\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "	</div>						                                                                                     " +
                "  </div>"
        },
        {
            element: "#tourstep-4",
            placement: "right",
            content: l("fieldChooserStep-4"),
            template: "<div class='popover tour'>                                                                           " +
                "	<div class='arrow'></div>                                                                                        " +
                "	<h3 class='popover-title'></h3>                                                                                  " +
                "	<div class='popover-content'></div>                                                                              " +
                "	<div class='popover-navigation'>                                                                                 " +
                "		<button class='btn btn-default tour-btn' data-role='prev'>« "+l("back")+"</button>                                    " +
                "		<span data-role='separator'>|</span>                                                                         " +
                "		<button class='btn btn-default tour-btn' data-role='next'>"+l("next")+" »</button>                                   " +
                "		<button onclick='closeTour(\"fieldChooser\")' class='btn btn-default tour-btn' data-role='end'>"+l("finish")+"</button>" +
                "	</div>						    " +
                "  </div>"
        }
    ],
    animation: true,
    backdrop: true,
    storage: false,
    smartPlacement: true,
});


function initTour(page) {
    var hide = lsGet(page + "-tour-hide");

    if (hide != "1") {
        openTour(page);
    }
}



function closeTour(page) {
    lsSet(page + "-tour-hide", "1");
}
var tour;

function openTour(page) {
    lsSet(page + "-tour-hide", "0");
    if (page == "mali") {
        tour = mali_tour;
    } else if (page == "blg") {
        tour = blg_tour;
    } else if (page == "kkb") {
        tour = kkb_tour;
    } else if (page == "fieldChooser") {
        tour = field_chooser_tour;
    }
    tour.init();
    tour.start(true);
    tour.goTo(0);
}