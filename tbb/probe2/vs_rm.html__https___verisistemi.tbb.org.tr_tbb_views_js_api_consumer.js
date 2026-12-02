var routes = {};
routes.maliTablolar = 'maliTablolar';
routes.bankaGruplari = 'bankaGruplari';
routes.bankaGrupDonemlerAll = 'bankaGrupDonemlerAll';
routes.bankaGrupDonemler = 'bankaGrupDonemler';
routes.bankalar = 'bankalar';
routes.donemler = 'donemler';
routes.donemlerIds = 'donemlerIds';
routes.degerler = 'degerler';
routes.allMaliTablolar = 'allMaliTablolar';
routes.allBankalar = 'allBankalar';
routes.allDegerler = 'allDegerler';
routes.blgYillarAll = 'blgYillarAll';
routes.blgYillar = 'blgYillar';
routes.blgBolgeler = 'blgBolgeler';
routes.blgParametreler = 'blgParametreler';
routes.blgDegerler = 'blgDegerler';
routes.blgParametrelerAll = 'blgParametrelerAll';
routes.blgBolgelerAll = 'blgBolgelerAll';
routes.maliTablolarAll = 'maliTablolarAll';
routes.maliTablolarById = 'maliTablolarById';

routes.kkbYillar = 'kkbYillarAll';
routes.kkbKategoriler = 'kkbKategoriler';
routes.kkbRaporAdi = 'kkbRaporAdi';
routes.kkbDegerler = 'kkbDegerler';
routes.kkbRaporAdiAll = 'kkbRaporAdiAll';
routes.kkbKategorilerAll = 'kkbKategorilerAll';


function getDonemler() {
    var postData = {};
    postData.route = routes.donemler;
    return post(endpoint, postData);
}

function getDonemIds(selectedTerms) {
    var postData = {};
    postData.route = routes.donemlerIds;
    postData.donemler = selectedTerms;
    return post(endpoint, postData);
}

function getParameters(selectedTerms, selectedBanks) {

    var postData = {};
    postData.route = routes.maliTablolar;
    postData.donemler = selectedTerms;
    postData.bankalar = selectedBanks;
    return post(endpoint, postData);
}

function getParametersById(selectedParams) {
    var postData = {};
    postData.route = routes.maliTablolarById;
    postData.maliTablolar = selectedParams;
    return post(endpoint, postData);
}



function getParametersAll() {

    var postData = {};
    postData.route = routes.maliTablolarAll;
    return post(endpoint, postData);
}

function getBankGroups(selectedTerms, selectedParams) {
    var postData = {};
    postData.route = routes.bankaGruplari;
    postData.donemler = selectedTerms;
    postData.maliTablolar = selectedParams.produceSubArray("UNIQUE_KEY");
    return post(endpoint, postData);
}

function getBankGroupTermsAll() {
    var postData = {};
    postData.route = routes.bankaGrupDonemlerAll;
    return post(endpoint, postData);
}

function getBankGroupTerms(selectedTerms, selectedBankGroupParams) {
    var postData = {};
    postData.route = routes.bankaGrupDonemler;
    postData.bankaGruplari = selectedBankGroupParams;
    postData.donemler = selectedTerms;
    return post(endpoint, postData);
}

function getBanks(selectedTerms, selectedParams) {
    var postData = {};
    postData.route = routes.bankalar;
    postData.donemler = selectedTerms;
    postData.maliTablolar = selectedParams.produceSubArray("UNIQUE_KEY");
    return post(endpoint, postData);
}


function getValues(selectedTerms, selectedParams, selectedBanks, selectedBankGroups) {
    var postData = {};
    postData.route = routes.degerler;
    postData.donemler = selectedTerms;
    postData.maliTablolar = selectedParams.produceSubArray("UNIQUE_KEY");
    postData.bankalar = selectedBanks;
    postData.bankaGruplari = selectedBankGroups;
    return post(endpoint, postData);

}



function apiTest(selectedParams, selectedTerms) {
    var postData = {};
    postData.route = routes.test;
    postData.donemler = selectedTerms;
    postData.maliTablolar = selectedParams;
    return post(endpoint, postData);
}

function getUsers(filters) {
    var postData = filters;
    var currentEndPoint = baseEndPoint + "users/";
    return post(currentEndPoint, postData);
}

function getProps() {
    var postData = {};
    var currentEndPoint = baseEndPoint + "getProps/";
    return post(currentEndPoint, postData);
}

function setProps(settingsData) {
    var postData = settingsData;
    var currentEndPoint = baseEndPoint + "setProps/";
    return post(currentEndPoint, postData);
}

function getSystemParam(key) {
    var postData = { "key": key };
    var currentEndPoint = baseEndPoint + "getSystemParam/";
    return post(currentEndPoint, postData);
}

function editUser(id, user) {
    var postData = { "id": id, "user": user };
    var currentEndPoint = baseEndPoint + "users/";
    return put(currentEndPoint, postData);
}

function addUser(user) {
    var postData = user;
    var currentEndPoint = baseEndPoint + "users/";
    return put(currentEndPoint, postData);
}

function deleteUser(id) {
    var postData = { "_id": id }
    var currentEndPoint = baseEndPoint + "users/";
    return deleteCall(currentEndPoint, postData);
}

function activateUser(id) {
    var postData = { "id": id }
    var currentEndPoint = baseEndPoint + "activateUser/";
    return post(currentEndPoint, postData);
}

function getAllParameters() {
    var postData = {};
    postData.route = routes.allMaliTablolar;
    return post(endpoint, postData);
}

function getAllBanks() {
    var postData = {};
    postData.route = routes.allBankalar;
    return post(endpoint, postData);
}


function getAllValues(donemler, bankalar, maliTablolar) {
    var postData = {};
    postData.route = routes.allDegerler;
    postData.donemler = donemler;
    postData.maliTablolar = maliTablolar;
    postData.bankalar = bankalar
    return post(endpoint, postData);
}

function login(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "login/";
    return post(currentEndPoint, postData);
}

function getLogTypes() {
    var currentEndPoint = baseEndPoint + "logTypes/";
    return get(currentEndPoint);
}

function getLogs(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "logs/";
    return post(currentEndPoint, postData);
}

function getDashboardStats(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "dashboardStats/";
    return post(currentEndPoint, postData);
}

//DASHBOARD CONSUMER 

function getDashboardAll() {

    var postData = {};
    var currentEndPoint = baseEndPoint + "dashboards/";
    return post(currentEndPoint, postData);
}

function getDashboards(filters) {
    var postData = {};
    postData.filters = filters;
    var currentEndPoint = baseEndPoint + "dashboards/";
    return post(currentEndPoint, postData);
}

function getPublicDashboards() {
    var postData = {};
    var currentEndPoint = baseEndPoint + "publicDashboards/";
    return post(currentEndPoint, postData);
}

function publishDashboard(id, type) {

    var postData = {};
    postData.id = id,
        postData.type = type;
    var currentEndPoint = baseEndPoint + "publishDashboard/";
    return post(currentEndPoint, postData);
}


function getUserDashboards(uid) {
    var postData = {};

    postData.filters = {
        "deleted": false,
        "userId": uid
    }
    var currentEndPoint = baseEndPoint + "dashboards/";
    return post(currentEndPoint, postData);
}

function getDashboardById(id) {
    var md = new MobileDetect(window.navigator.userAgent);
    var browser = platform.name;
    var type = "Bilgisayar";
    if (md.phone()) {
        type = "Telefon";
    }
    if (md.tablet()) {

        type = "Tablet";
    }
    var postData = {
        "id": id,
        "browser": browser,
        "type": type
    };
    var currentEndPoint = baseEndPoint + "getDashboardWithId/";
    return post(currentEndPoint, postData);
}

function deleteDashboard(id) {
    var postData = { "_id": id }
    var currentEndPoint = baseEndPoint + "dashboards/";
    return deleteCall(currentEndPoint, postData);
}

function editDashboard(id, dashboardData) {
    var postData = { "id": id, "dashboard": dashboardData };
    var currentEndPoint = baseEndPoint + "dashboards/";
    return put(currentEndPoint, postData);
}

function addDashboard(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "dashboards/";
    return put(currentEndPoint, postData);
}

function getBlgYillarAll() {
    var postData = {};
    postData.route = routes.blgYillarAll;
    return post(endpoint, postData);
}


function getBlgYillar(selectedBolgeler, selectedParametreler) {
    var postData = {};
    postData.route = routes.blgYillar;
    postData.paramBolgeler = selectedBolgeler;
    postData.paramParametreler = selectedParametreler;
    return post(endpoint, postData);
}

function getBlgParametreler(selectedYillar, selectedBolgeler) {
    var postData = {};
    postData.route = routes.blgParametreler;
    postData.paramYillar = selectedYillar;
    postData.paramBolgeler = selectedBolgeler;
    return post(endpoint, postData);
}

function getBlgBolgeler(selectedYillar, selectedParametreler) {
    var postData = {};
    postData.route = routes.blgBolgeler;
    postData.paramYillar = selectedYillar;
    postData.paramParametreler = selectedParametreler;
    return post(endpoint, postData);
}

function getUserAdminStatus(uid) {

    var postData = {

        "filters": {

            "_id": uid
        }
    };

    var currentEndPoint = baseEndPoint + "users/";
    return post(currentEndPoint, postData);

}

/*Widget Consumer */

function addWidget(widget) {

    var postData = widget;
    var currentEndPoint = baseEndPoint + "widgets/";
    return put(currentEndPoint, postData);

}

function editWidget(id, widget) {

    var postData = {

        id: id,
        widget: widget
    }

    var currentEndPoint = baseEndPoint + "widgets/";
    return put(currentEndPoint, postData);

}

function addToHomePage(id, widget) {

    var postData = {

        id: id,
        widget: widget
    }

    var currentEndPoint = baseEndPoint + "homePageCharts/";
    return put(currentEndPoint, postData);

}

function getHomePageCharts() {
    var postData = {};
    var currentEndPoint = baseEndPoint + "getHomePageCharts/";
    return post(currentEndPoint, postData);
}

function getWidgets(widget) {

    var postData = widget;
    var currentEndPoint = baseEndPoint + "widgets/";
    return put(currentEndPoint, postData);

}


function deleteWidget(id) {

    var postData = {

        "_id": id
    }
    var currentEndPoint = baseEndPoint + "widgets/";
    return deleteCall(currentEndPoint, postData);

}

function getDashboardWidgets(dshId) {

    var postData = {

        "filters": {
            "dashboard_id": dshId
        }
    }
    var currentEndPoint = baseEndPoint + "widgets/";
    return post(currentEndPoint, postData);
}

function getWidgetById(id) {

    var postData = {
        "id": id
    }
    var currentEndPoint = baseEndPoint + "widgetById/";
    return post(currentEndPoint, postData);
}

function getBlgParametrelerAll() {
    var postData = {};
    postData.route = routes.blgParametrelerAll;
    return post(endpoint, postData);
}

function getBlgBolgelerAll() {
    var postData = {};
    postData.route = routes.blgBolgelerAll;
    return post(endpoint, postData);

}

function getBlgDegerler(selectedYillar, selectedBolgeler, selectedParametreler) {
    var postData = {};
    postData.route = routes.blgDegerler;
    postData.paramYillar = selectedYillar;
    postData.paramBolgeler = selectedBolgeler;
    postData.paramParametreler = selectedParametreler;
    return post(endpoint, postData);
}

/*kkb*/

function getKkbYillarAll() {
    var postData = {};
    postData.route = routes.kkbYillar;
    return post(endpoint, postData);
}

function getKkbRaporAdi(selectedYillar, selectedBolgeler) {
    var postData = {};
    postData.route = routes.kkbRaporAdi;
    postData.paramYillar = selectedYillar;
    postData.paramBolgeler = selectedBolgeler;
    return post(endpoint, postData);
}

function getKkbKategoriler(selectedYillar, selectedParametreler) {
    var postData = {};
    postData.route = routes.kkbKategoriler;
    postData.paramYillar = selectedYillar;
    postData.paramParametreler = selectedParametreler;
    return post(endpoint, postData);
}

function getKkbRaporAdiAll() {
    var postData = {};
    postData.route = routes.kkbRaporAdiAll;
    return post(endpoint, postData);
}

function getKkbKategorilerAll(filters) {
    var postData = {};
    postData.filters = filters;
    postData.route = routes.kkbKategorilerAll;
    return post(endpoint, postData);

}
//buraya bakarlar.. baktilar
function getKkbDegerler(selectedKategoriler, selectedYillar, selectedRaporAdlari) {
    var postData = {};
    postData.route = routes.kkbDegerler;
    postData.paramKategoriler = selectedKategoriler;
    postData.paramYillar = selectedYillar;
    postData.paramRaporAdlari = selectedRaporAdlari;
    return post(endpoint, postData);
}


function updateData() {
    var currentEndPoint = baseEndPoint + "updateData";
    return post(currentEndPoint);
}

function sendMail(type, name, userId) {
    var postData = {};
    postData.type = type;
    postData.dshName = name;
    postData.userId = userId;
    var currentEndPoint = baseEndPoint + "mail/";
    return post(currentEndPoint, postData);
}

function getDatesByRange(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "getDatesByRange/";
    return post(currentEndPoint, postData);
}


function log(data) {
    var currentEndPoint = baseEndPoint + "log/";
    return post(currentEndPoint, data);
}

function isAtHomePage(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "isAtHomePage/";
    return post(currentEndPoint, postData);
}

function removeFromHomePage(data) {
    var postData = data;
    var currentEndPoint = baseEndPoint + "removeFromHomePage/";
    return post(currentEndPoint, postData);
}