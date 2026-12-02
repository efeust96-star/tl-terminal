var treeInstance;
var selectedNode;
var buildedTree = new Array();

function selectNode(instance, node, outputItem) {

}

function isChild(node) {
    return node.parent;
}

function updateTree(instance, targetDiv, displayName, primaryKey, parentKey, removeMethod) {
    buildedTree = new Array();
    var nodes = instance.getNodes();
    for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].selected) {
            buildedTree.push(nodes[i].itemData);
        }
        addRecursive(nodes[i], displayName, primaryKey, parentKey);
    }

    // $(function(){
    var instanceTemp = $(targetDiv).dxTreeView({
        items: buildedTree,
        dataStructure: "plain",
        parentIdExpr: parentKey,
        keyExpr: primaryKey,
        // displayExpr: displayName,
        itemTemplate: function(itemData, itemIndex, itemElement) {
            itemElement.append("<div>" +
                "<span>" + itemData[displayName] + "</span>" +
                "<div class='btn-dx-select remove' title='Sil' onclick='" + removeMethod.name + "(" + itemData[primaryKey] + ")" + "'></div>");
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
    // });
    return { "instance": instanceTemp, "nodes": buildedTree };
}

function updateTree2(targetDiv, displayName, primaryKey, parentKey, removeMethod, prop_obj, cache_data) {

    buildedTree = new Array();
    var obj = prop_obj.selectedItems;
    for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
            if (obj[key] == true) {
                var element = cache_data[key];
                buildedTree.addUniqueByKey(primaryKey, element);
                if (element.PARENTS) {
                    for (var i = 0; i < element.PARENTS.length; i++) {
                        buildedTree.addUniqueByKey(primaryKey, cache_data[parseInt(element.PARENTS[i])]);
                    }
                }
            }
        }
    }

    var instanceTemp = $(targetDiv).dxTreeView({
        items: buildedTree,
        dataStructure: "plain",
        parentIdExpr: parentKey,
        keyExpr: primaryKey,
        itemTemplate: function(itemData, itemIndex, itemElement) {
            itemElement.append("<div>" +
                "<span>" + itemData[displayName] + "</span>" +
                "<div class='btn-dx-select remove' title='Sil' onclick='" + removeMethod.name + "(" + itemData[primaryKey] + ")" + "'></div>");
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
    return { "instance": instanceTemp, "nodes": buildedTree };
}

function addRecursive(node, displayName, primaryKey, parentKey) {
    for (var i = 0; i < node.children.length; i++) {
        if (node.children[i].selected) {
            var itemToPush = getNodeElementForPlainTree(node.children[i], displayName, primaryKey, parentKey);
            buildedTree.push(itemToPush);
        }
        addRecursive(node.children[i], displayName, primaryKey, parentKey);
    }
}

function getNodeElementForPlainTree(node, displayName, primaryKey, parentKey) {
    var pid = undefined;
    var tempNode = node;
    var returnItem = node.itemData;
    while (tempNode.parent) {
        tempNode = tempNode.parent;
        if (tempNode.selected) {
            pid = tempNode.itemData[primaryKey];
            break;
        }
    }
    if (pid != undefined) {
        returnItem[parentKey] = pid;
    } else {
        var newItem = {};
        newItem[primaryKey] = returnItem[primaryKey];
        newItem[displayName] = returnItem[displayName];
        newItem.selected = true;
        newItem.expanded = false;
        returnItem = newItem;
    }
    return returnItem;
}


function treeNodeSelect(treeInstance, type, nodeId, props_obj, swapSelectionType) {
    var node = getNode(treeInstance, nodeId);
    var treeElement = treeInstance.element();
    switch (type) {
        case 1: //all
            var currentState = props_obj.selectedItems[nodeId];
            if (swapSelectionType == true) {
                if (currentState == true) {
                    selectRecursive(props_obj, node, true);
                }
            } else {
                if (currentState == true) {
                    selectRecursive(props_obj, node, false);
                } else {
                    selectRecursive(props_obj, node, true);
                }
            }
            break;
        case 0: //single
            var currentState = props_obj.selectedItems[nodeId];
            if (swapSelectionType == true) {
                if (currentState == true) {
                    selectRecursive(props_obj, node, false);
                    selectNode_data(props_obj, nodeId, true);
                }
            } else {
                if (currentState == true) {
                    selectNode_data(props_obj, nodeId, false);
                } else {
                    selectNode_data(props_obj, nodeId, true);
                }
            }
            break;
    }
}


function selectRecursive(prop_obj, node, newVal) {
    selectNode_data(prop_obj, node.key, newVal);
    for (var i = 0; i < node.children.length; i++) {
        selectRecursive(prop_obj, node.children[i], newVal);
    }
}

var childrenCount;

function getCountOfChildren(node) {
    childrenCount = 0;
    getChildrenCountRecursive(node);
}

function getChildrenCountRecursive(node) {
    if (node == undefined || node.children == undefined) {
        return;
    }
    childrenCount += node.children.length;
    for (var i = 0; i < node.children.length; i++) {
        getChildrenCountRecursive(node.children[i]);
    }
}

function selectNode_data(prop_obj, key, newVal) {
    if (newVal == true) {
        // if(Object.keys(prop_obj.selectedItems).length < 1000){
        prop_obj.selectedItems[key] = newVal;
        // }
    } else {
        delete prop_obj.selectedItems[key];
    }
}

function setNodes_visual(mainTree, prop_obj) {
    var treeElement = mainTree.element();
    jQuery("li", jQuery(treeElement)).each(function() {
        var key = parseInt(jQuery(this).attr("data-item-id"));
        if (prop_obj.selectedItems[key]) {
            jQuery(this).addClass("dx-state-selected");
            if ($(".btn-dx-select.all", $(this)).length == 0) {
                $(".btn-dx-select.only", $(this)).first().addClass("active");
            }
        } else {
            jQuery(this).removeClass("dx-state-selected");
            if ($(".btn-dx-select.all", $(this)).length == 0) {
                $(".btn-dx-select.only", $(this)).first().removeClass("active");
            } else {
                $('.btn-dx-select.all', $(this)).first().removeClass("active");
                $('.btn-dx-select.only', $(this)).first().removeClass("active");
            }
        }
    });
}

function setNodes_icons(mainTree, prop_obj, checkTree) {
    var treeElement = mainTree.element();
    jQuery("li", jQuery(treeElement)).each(function() {
        var key = parseInt(jQuery(this).attr("data-item-id"));
        if (prop_obj.selectedItems[key]) {
            jQuery(this).addClass("dx-state-selected");
            if (checkTree) {
                var mainNode = getNode(mainTree, key);
                var checkNode = getNode(checkTree, key);
                getCountOfChildren(mainNode);
                var mainCount = childrenCount;
                getCountOfChildren(checkNode);
                var checkCount = childrenCount;
                if (mainCount == checkCount && mainCount != 0) {
                    $(".btn-dx-select.all", $(this)).first().addClass("active");
                } else {
                    $(".btn-dx-select.only", $(this)).first().addClass("active");
                }
            }
        } else {
            jQuery(this).removeClass("dx-state-selected");
        }
    });
}

function selectNode_render(node, prop_obj, checkTree) {
    var nodeElement = node.itemElement;
    var liElement = jQuery(nodeElement).closest(".dx-treeview-node");
    var key = parseInt(jQuery(liElement).attr("data-item-id"));
    if (prop_obj.selectedItems[key]) {
        jQuery(liElement).addClass("dx-state-selected");
    } else {
        jQuery(liElement).removeClass("dx-state-selected");
    }
    if (checkTree) {
        if ($(liElement).hasClass("dx-state-selected")) {
            var mainTree = node.component;
            var mainNode = getNode(mainTree, key);
            var checkNode = getNode(checkTree, key);
            getCountOfChildren(mainNode);
            var mainCount = childrenCount;
            getCountOfChildren(checkNode);
            var checkCount = childrenCount;
            if (mainCount == checkCount && mainCount != 0) {
                $(".btn-dx-select.all", $(liElement)).first().addClass("active");
            } else {
                $(".btn-dx-select.only", $(liElement)).first().addClass("active");
            }
        } else {
            $(".btn-dx-select.all", $(liElement)).first().removeClass("active");
            $(".btn-dx-select.only", $(liElement)).first().removeClass("active");
        }
    }
}

function selectNode_render_bykey(key, mainTree, prop_obj, checkTree) {

    var liElement = $(".dx-treeview-node[data-item-id=" + key + "]", $(mainTree.element()));
    if (prop_obj.selectedItems[key]) {
        jQuery(liElement).addClass("dx-state-selected");
    } else {
        jQuery(liElement).removeClass("dx-state-selected");
    }
    if (checkTree) {
        if ($(liElement).hasClass("dx-state-selected")) {
            var mainNode = getNode(mainTree, key);
            var checkNode = getNode(checkTree, key);
            getCountOfChildren(mainNode);
            var mainCount = childrenCount;
            getCountOfChildren(checkNode);
            var checkCount = childrenCount;
            if (mainCount == checkCount) {
                $(".btn-dx-select.all", $(liElement)).first().addClass("active");
                $(".btn-dx-select.only", $(liElement)).first().removeClass("active");
            } else {
                $(".btn-dx-select.only", $(liElement)).first().addClass("active");
                $(".btn-dx-select.all", $(liElement)).first().removeClass("active");
            }
        } else {
            $(".btn-dx-select.all", $(liElement)).first().removeClass("active");
            $(".btn-dx-select.only", $(liElement)).first().removeClass("active");
        }
    }
}

function getNode(treeInstance, nodeId) {
    var returnNode = undefined;
    findTreeNodeById(treeInstance, nodeId);
    returnNode = dx_selectedNode;
    return returnNode;
}

function findNode(obj, nodeId) {

    for (var i = 0; i < obj.children.length; i++) {
        if (obj.children[i].key == nodeId) {
            dx_selectedNode = obj.children[i];
        }
    }
    for (var i = 0; i < obj.children.length; i++) {
        findNode(obj.children[i], nodeId);
    }
}

function findTreeNodeById(treeInstance, nodeId) {
    var nodes = treeInstance.getNodes();
    dx_selectedNode = undefined;
    var i = 0;
    while (dx_selectedNode == undefined && i < nodes.length) {
        if (nodes[i].key == nodeId) {
            dx_selectedNode = nodes[i];
        }
        findNode(nodes[i], nodeId);
        i++;
    }
}

function removeNode(treeInstance, value) {
    var returnArr = new Array();
    var deletedArr = new Array();
    var nodes = treeInstance.getNodes();
    removeNodeLV1(nodes, value, returnArr, deletedArr, true);
    return { newArray: returnArr, deletedArray: deletedArr };
}

function removeNodeLV1(nodes, value, returnArr, deletedArr, state) {
    for (var i = 0; i < nodes.length; i++) {
        if (state) {
            if (nodes[i].key != value) {
                returnArr.push(nodes[i].itemData);
                removeNodeLV1(nodes[i].children, value, returnArr, deletedArr, true);
            } else {
                deletedArr.push(nodes[i].itemData);
                removeNodeLV1(nodes[i].children, value, returnArr, deletedArr, false)
            }
        } else {
            deletedArr.push(nodes[i].itemData);
            removeNodeLV1(nodes[i].children, value, returnArr, deletedArr, false)
        }
    }
}