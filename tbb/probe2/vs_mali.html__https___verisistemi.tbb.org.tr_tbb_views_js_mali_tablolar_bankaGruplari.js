function bankaGruplariCreate(data) {
    dx_bankaGruplari = $("#bankaGruplariTree").dxTreeView({
        items: data.filter(function(record) { return record.AKTIF == 1 }),
        dataStructure: "plain",
        parentIdExpr: "UST_GRUP_NO",
        keyExpr: "GRUP_NO",
        displayExpr: "TR_ADI",
        width: "100%",
        selectionMode: "multiple",
        selectNodesRecursive: false,
        itemTemplate: function(itemData, itemIndex, itemElement) {
            itemElement.append('<div>' +
                '<span onclick="bankaGruplari_select(0, ' + itemData.GRUP_NO + ' )">' + itemData.TR_ADI + '</span>' + '</div>');
        },
        onItemSelectionChanged: function(e) {
            var item = e.node;
            if (item.selected == true) {
                props_bankaGruplari.selectedItems[e.node.key] = true;
            } else {
                props_bankaGruplari.selectedItems[e.node.key] = false;
            }
            filterBasketHandler(2, "TR_ADI");
            hasChange.bankaGruplari = true;
            lsSet("mlt_props_bankaGruplari", props_bankaGruplari);
        },
        onItemRendered: function(itemIndex) {
            selectNode_render(itemIndex, props_bankaGruplari);
        }
    }).dxTreeView("instance");

    dx_bankaGruplari.expandAll();
    if (props_bankaGruplari != undefined) {
        if (Object.keys(props_bankaGruplari).length > 0) {
            bankaGruplariRefresh(data);
            setNodes_icons(dx_bankaGruplari, props_bankaGruplari, dx_fbs_bankaGruplari);
        }
    }
}

function bankaGruplariRefresh(data) {
    dx_bankaGruplari.option("dataSource", data.filter(function(record) { return record.AKTIF == 1 }));
    dx_bankaGruplari.repaint();

    for (var key in props_bankaGruplari.selectedItems) {
        if (props_bankaGruplari.selectedItems.hasOwnProperty(key)) {
            if (props_bankaGruplari.selectedItems[key] == true) {
                dx_bankaGruplari.selectItem(key);
            }
        }
    }



    for (var key in props_bankaGruplari.expandedItems) {
        if (props_bankaGruplari.expandedItems.hasOwnProperty(key)) {
            if (props_bankaGruplari.expandedItems[key] == true) {
                if (data.containsVal("UNIQUE_KEY", key) == true) {
                    dx_bankaGruplari.expandItem(key);
                }
            }
        }
    }


    filterBasketHandler(2, "TR_ADI");
    //will be checked
    props_bankaGruplari.selectedItems = {};
    for (var i = 0; i < selected.bankaGruplariArr.length; i++) {
        props_bankaGruplari.selectedItems[selected.bankaGruplariArr[i].GRUP_NO] = true;
    }

    dx_bankaGruplari.expandAll();
}

// function setParamsForApi(){
//     selected.bankaGruplariParams = new Array();
//     var nodes = dx_bankaGruplari.getNodes();
//     addYoungestChilds(nodes);
// }

// function addYoungestChilds(nodes){
//     for(var i = 0 ; i < nodes.length ; i++){
//         if(nodes[i].children.length != undefined){
//             if(nodes[i].children.length < 1){
//                 selected.bankaGruplariParams.addUnique(nodes[i].itemData.GRUP_NO);
//             }
//             else{
//                 addYoungestChilds(nodes[i].children);
//             }
//         }
//     }
// }

function setParamsForApi() {
    selected.bankaGruplariParams = new Array();
    var nodes = dx_bankaGruplari.getNodes();
    setParamsForApiHelper(nodes, selected.bankaGruplariParams);
}

function setParamsForApiHelper(nodes, paramsArr) {
    for (var i = 0; i < nodes.length; i++) {
        if (props_bankaGruplari.selectedItems[nodes[i].key] == true) {
            //if (nodes[i].children.length == 0) {
            paramsArr.addUnique(nodes[i].key);
            //}
            /*var arr = getYoungestChildsParametric(nodes[i].children);
            for (var j = 0; j < arr.length; j++) {
                paramsArr.addUnique(arr[j]);
            }*/
        }
        setParamsForApiHelper(nodes[i].children, paramsArr);
    }
}

function getYoungestChildsParametric(tree) {
    var arr = new Array();
    addYoungestChildsParametric(tree, arr);
    return arr;
}

function addYoungestChildsParametric(nodes, arr) {
    for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].children.length != undefined) {
            if (nodes[i].children.length < 1) {
                arr.addUnique(nodes[i].key);
            } else {
                addYoungestChildsParametric(nodes[i].children, arr);
            }
        }
    }
}



function removeFromBasket_bankaGrup(key) {
    var returnObj = removeNode(dx_fbs_bankaGruplari, key);
    selected.bankaGruplariArr = returnObj.newArray;
    var deletedItems = returnObj.deletedArray;
    for (var i = 0; i < deletedItems.length; i++) {
        props_bankaGruplari.selectedItems[deletedItems[i].GRUP_NO] = false;
    }

    setNodes_visual(dx_bankaGruplari, props_bankaGruplari);
    hasChange.bankaGruplari = true;
    filterBasketHandler(2, "TR_ADI");
}

function bankaGruplari_select(type, elementId) {
    treeNodeSelect(dx_bankaGruplari, type, elementId, props_bankaGruplari);
    setNodes_visual(dx_bankaGruplari, props_bankaGruplari);
    hasChange.bankaGruplari = true;
    filterBasketHandler(2, "TR_ADI");
    lsSet("mlt_props_bankaGruplari", props_bankaGruplari);
}


function handlerFilterBasket_bankaGruplari(targetDiv, displayName, primaryKey, parentKey, removeMethod, prop_obj, cache_data) {
    buildedTree = new Array();
    var returnNodes = new Array();
    var passiveItems = new Array();
    var obj = prop_obj.selectedItems;
    for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
            if (obj[key] == true) {
                var element = cache_data[key];
                buildedTree.addUniqueByKey(primaryKey, element);
                while (element.UST_GRUP_NO != 0) {
                    buildedTree.addUniqueByKey(primaryKey, cache_data[parseInt(element.UST_GRUP_NO)]);
                    element = cache_data[parseInt(element.UST_GRUP_NO)];
                }
            }
        }
    }

    for (var i = 0; i < buildedTree.length; i++) {
        var key = buildedTree[i][primaryKey];
        if (obj[key]) {
            buildedTree[i].real = true;
            returnNodes.push(buildedTree[i]);
        } else {
            buildedTree[i].real = false;
            passiveItems.push(buildedTree[i]);
        }
    }
    buildedTree.sortAlphabetically("TR_ADI");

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
    return { "instance": instanceTemp, "nodes": returnNodes };
}