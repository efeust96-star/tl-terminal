function maliTablolarCreate(data) {
    data.sortAlphabetically("SORT_KEY");

    dx_maliTablolar = $("#maliTablolarTree").dxTreeView({
        items: data,
        dataStructure: "plain",
        parentIdExpr: "UST_UK",
        keyExpr: "UNIQUE_KEY",
        displayExpr: "TR_ADI",
        width: "100%",
        selectionMode: "multiple",
        selectNodesRecursive: false,
        // showCheckBoxesMode: "normal",
        // searchEnabled: true,
        searchEditorOptions: {
            placeholder: l("search")
        },
        itemTemplate: function(itemData, itemIndex, itemElement) {
            itemElement.append('<div>' +
                '<span>' + itemData.TR_ADI + '</span>' +
                '<div class="btn-dx-select all" title="' + l("multiSelect") + '" onclick="maliTablolar_select(1, ' + itemData.UNIQUE_KEY + ', this )"></div>' +
                '<div class="btn-dx-select only" onclick="maliTablolar_select(0, ' + itemData.UNIQUE_KEY + ', this )" title="' + l("oneSelect") + '"></div></div>');
        },
        onItemClick: function(e) {
            // if(e.node.expanded){
            //     e.component.collapseItem(e.node.key);
            //     props_maliTablolar.expandedItems[e.node.key] = false;
            // }else{
            //     e.component.expandItem(e.node.key);
            //     props_maliTablolar.expandedItems[e.node.key] = true;
            // }

        },
        onItemSelectionChanged: function(e) {
            var item = e.node;
            if (item.selected == true) {
                props_maliTablolar.selectedItems[e.node.key] = true;
            } else {
                props_maliTablolar.selectedItems[e.node.key] = false;
            }
        },
        onItemRendered: function(itemIndex) {
            selectNode_render(itemIndex, props_maliTablolar, dx_fbs_maliTablolar);
        }
    }).dxTreeView("instance");

    if (props_maliTablolar != undefined) {
        if (Object.keys(props_maliTablolar).length > 0) {
            maliTablolarRefresh(data);
            setNodes_icons(dx_maliTablolar, props_maliTablolar, dx_fbs_maliTablolar);
        }
    }

}

function maliTablolar_select(type, elementId, element) {


    var listNode = $(element).closest(".dx-treeview-node");
    var nodeSelected = $(listNode).hasClass("dx-state-selected");
    var willBeSwapped = false;
    if (parseInt(type) == 0) { //only
        if (nodeSelected) {
            if ($(".all", $(listNode)).first().hasClass("active")) {
                willBeSwapped = true;
            }
        }
    } else if (parseInt(type) == 1) { //all
        if (nodeSelected) {
            if ($(".only", $(listNode)).first().hasClass("active")) {
                willBeSwapped = true;
            }
        }
    }

    treeNodeSelect(dx_maliTablolar, type, elementId, props_maliTablolar, willBeSwapped);
    hasChange.maliTablolar = true;
    mobileRefresh.bankalar = true;
    filterBasketHandler(0, "TR_ADI");
    setNodes_visual(dx_maliTablolar, props_maliTablolar);
    reBuildMainTree_maliTablolar(elementId, element);
    lsSet("mlt_props_maliTablolar", props_maliTablolar);
}


function removeFromBasket_maliTablo(key) {
    var returnObj = removeNode(dx_fbs_maliTablolar, key);
    selected.maliTablolarArr = returnObj.newArray;
    var deletedItems = returnObj.deletedArray;
    for (var i = 0; i < deletedItems.length; i++) {
        props_maliTablolar.selectedItems[deletedItems[i].UNIQUE_KEY] = false;
    }
    hasChange.maliTablolar = true;
    mobileRefresh.bankalar = true;
    filterBasketHandler(0, "TR_ADI");
    setNodes_visual(dx_maliTablolar, props_maliTablolar);

    var nodeInMainTree = $(".dx-treeview-node[data-item-id=" + key + "]", $(dx_maliTablolar.element()));
    reBuildMainTree_maliTablolar(key, nodeInMainTree);
}

function maliTablolarRefresh(data) {
    data.sortAlphabetically("SORT_KEY");
    dx_maliTablolar.option("dataSource", data);
    dx_maliTablolar.repaint();

    for (var key in props_maliTablolar.expandedItems) {
        if (props_maliTablolar.expandedItems.hasOwnProperty(key)) {
            if (props_maliTablolar.expandedItems[key] == true) {
                if (data.containsVal("UNIQUE_KEY", key) == true) {
                    dx_maliTablolar.expandItem(key);
                }
            }
        }
    }

    filterBasketHandler(0, "TR_ADI");
    setNodes_visual(dx_maliTablolar, props_maliTablolar);
}

function reBuildMainTree_maliTablolar(key, element) {
    //agacin gorunen alanlarinda child ve parentlarin tumunun gorunup gorunmedigi kontrolleri

    selectNode_render_bykey(key, dx_maliTablolar, props_maliTablolar, dx_fbs_maliTablolar);
    var node = getNode(dx_maliTablolar, key);
    var nodeData = node.itemData;
    if (nodeData.PARENTS != undefined) {
        for (var i = 0; i < nodeData.PARENTS.length; i++) {
            selectNode_render_bykey(nodeData.PARENTS[i], dx_maliTablolar, props_maliTablolar, dx_fbs_maliTablolar);
        }
    }

    $(".dx-treeview-node", $(element).closest(".dx-treeview-node")).each(function() {
        var tempKey = parseInt(jQuery(this).attr("data-item-id"));
        selectNode_render_bykey(tempKey, dx_maliTablolar, props_maliTablolar, dx_fbs_maliTablolar);
    });


}

function handlerFilterBasket_maliTablolar(targetDiv, displayName, primaryKey, parentKey, removeMethod, prop_obj, cache_data) {
    buildedTree = new Array();
    var buildedTree_obj = {};
    var returnNodes = new Array();
    var passiveItems = new Array();
    var obj = prop_obj.selectedItems;
    for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
            if (obj[key] == true) {
                buildedTree_obj[key] = cache_data[key];
                // var element = cache_data[key];
                // buildedTree.addUniqueByKey(primaryKey, element);
                if (cache_data[key] && cache_data[key].PARENTS) {
                    for (var i = 0; i < cache_data[key].PARENTS.length; i++) {
                        // buildedTree.addUniqueByKey(primaryKey, cache_data[parseInt(element.PARENTS[i])]);
                        buildedTree_obj[cache_data[key].PARENTS[i]] = cache_data[cache_data[key].PARENTS[i]];
                    }
                }
            }
        }
    }

    for (var key in buildedTree_obj) {
        buildedTree.push(buildedTree_obj[key]);
    }

    for (var i = 0; i < buildedTree.length; i++) {
        if (buildedTree[i]) {
            var key = buildedTree[i][primaryKey];
            if (obj[key]) {
                buildedTree[i].real = true;
                returnNodes.push(buildedTree[i]);
            } else {
                buildedTree[i].real = false;
                passiveItems.push(buildedTree[i]);
            }
        }
    }

    buildedTree.sortAlphabetically("SORT_KEY");

    var instanceTemp = $(targetDiv).dxTreeView({
        items: buildedTree,
        dataStructure: "plain",
        parentIdExpr: parentKey,
        keyExpr: primaryKey,
        itemTemplate: function(itemData, itemIndex, itemElement) {
            var template;
            if (itemData.real) {
                template = "<div>" +
                    "<span>" + itemData[displayName] + "</span>" +
                    "<div class='btn-dx-select remove' title='" + l("delete") + "' onclick='" + removeMethod.name + "(" + itemData[primaryKey] + ")" + "'></div>";
            } else {
                template = "<div style='opacity: .6'>" +
                    "<span>" + itemData[displayName] + "</span>" +
                    "</div>";
            }
            itemElement.append(template);
        },
        width: "100%",
        onItemClick: function(e) {
            if (e.node.expanded) {
                e.component.collapseItem(e.node.key);
            } else {
                e.component.expandItem(e.node.key);
            }
        },
    }).dxTreeView("instance");

    for (var i = 0; i < passiveItems.length; i++) {
        instanceTemp.expandItem(passiveItems[i][primaryKey]);
    }
    return {
        "instance": instanceTemp,
        "nodes": returnNodes
    };
}