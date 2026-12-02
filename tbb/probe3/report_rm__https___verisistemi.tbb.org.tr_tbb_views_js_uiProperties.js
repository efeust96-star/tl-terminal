var endpoint = window.location.origin + '/api/router';
var baseEndPoint = window.location.origin + '/api/';
var tomcatEndPoint = window.location.origin + '/index.php?/tbb/';
var websocketEndPoint = (window.location.protocol == 'https:' ? 'wss' : 'ws') + '://' + window.location.host + '/consumer/status';
var krmWebSocketEndPoint = (window.location.protocol == 'https:' ? 'wss' : 'ws') + '://' + window.location.host + '/api/status';
var videoLocation = window.location.origin + "/videos";


window.dataLayer = window.dataLayer || [];

function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'UA-143530926-1');