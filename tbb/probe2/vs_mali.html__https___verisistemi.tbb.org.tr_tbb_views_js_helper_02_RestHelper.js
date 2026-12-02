 DATA_TYPE = "json";
 UN_AUTH_CODES = ["auth001", "auth002", "auth003", "auth004", "auth005", "auth006", "auth007"];
 options = {
     accepts: "application/json"
 };

 token = "asd";
 roleId = "1";

 function prepareHeaders() {
     return {
         token: token,
         role: roleId,
         ID: window.localStorage.getItem("userId"),
         LANG: currentLanguage
     };
 }

 function call(deferred, url, data, dataType, method, options) {
     var opts = jQuery.extend({}, options);
     if (options) {
         opts = jQuery.extend(opts, options);
     }
     jQuery.ajax(jQuery.extend(opts, {
         url: url,
         data: JSON.stringify(data),
         error: function(response, error, errorStack) {
             if (response.status == 200) {
                 if (response.responseJSON && response.responseJSON.exceptionCode && UN_AUTH_CODES.indexOf(response.responseJSON.exceptionCode) != -1) {
                     window.location.replace(BIApp.LogoutUrl);
                 }
                 deferred.resolve(response.responseJSON, response.status);
             } else {
                 deferred.reject(response.status, error, errorStack);
             }
         }.bind(this),
         dataType: dataType || 'json',
         contentType: "application/json",
         success: function(responseJSON, message, response) {
             if (response.status == 200) {
                 if (responseJSON && responseJSON.exceptionCode && UN_AUTH_CODES.indexOf(responseJSON.exceptionCode) != -1) {
                     window.location.replace(BIApp.LogoutUrl);
                 }
                 deferred.resolve(responseJSON, message, response);
             }
         }.bind(this),
         headers: prepareHeaders(),
         type: method
     }));
 }

 function get(url, data, dataType, options) {
     var deferred = jQuery.Deferred();
     call(deferred, url, data, dataType, 'GET', options);
     return deferred.promise();
 }

 function post(url, data, dataType, options) {
     var deferred = jQuery.Deferred();
     call(deferred, url, data, dataType, 'POST', options);
     return deferred.promise();
 }

 function put(url, data, dataType, options) {
     var deferred = jQuery.Deferred();
     call(deferred, url, data, dataType, 'PUT', options);
     return deferred.promise();
 }

 function deleteCall(url, data, dataType, options) {
     var deferred = jQuery.Deferred();
     call(deferred, url, data, dataType, 'DELETE', options);
     return deferred.promise();
 }