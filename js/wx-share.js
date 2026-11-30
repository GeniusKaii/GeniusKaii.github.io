/* 微信内分享卡片（好友 / 朋友圈）—— T1
 *
 * 只在微信内置浏览器运行。微信不读 og 标签，必须用 JS-SDK 的
 * updateAppMessageShareData（好友）和 updateTimelineShareData（朋友圈）
 * 才能让分享出去的是带标题和缩略图的卡片，而不是纯文字 URL。
 *
 * 前置条件（缺一不可）：
 *   1. 已认证公众号，且 kaii.fun 在「JS 接口安全域名」白名单里
 *   2. 有一个能算签名的服务端（AppSecret 不能进前端），见 tools/wx-sign-worker.js
 *
 * T1：签名服务还没部署，所以现在这一段拿不到配置、静默不生效。
 *     部署好 Worker 后把下面 SIGN_ENDPOINT 改过去即可，其余代码不用动。
 */
(function () {
  var ua = navigator.userAgent || '';
  if (ua.indexOf('MicroMessenger') === -1) return;   // 非微信环境直接退出

  var SIGN_ENDPOINT = '/wx-sign';   // T1：改成一个能算签名的地址

  function meta(sel) {
    var el = document.querySelector(sel);
    return el ? (el.getAttribute('content') || '') : '';
  }

  var link = location.href.split('#')[0];
  var title = meta('meta[property="og:title"]') || document.title;
  var desc = meta('meta[property="og:description"]') || '';
  var imgUrl = meta('meta[property="og:image"]') || '';

  function loadSdk(cb) {
    if (window.wx) return cb();
    var s = document.createElement('script');
    s.src = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
    s.onload = cb;
    s.onerror = function () {};
    document.head.appendChild(s);
  }

  loadSdk(function () {
    fetch(SIGN_ENDPOINT + '?url=' + encodeURIComponent(link), { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (!cfg || !cfg.appId) return;
        window.wx.config({
          debug: false,
          appId: cfg.appId,
          timestamp: cfg.timestamp,
          nonceStr: cfg.nonceStr,
          signature: cfg.signature,
          jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData']
        });
        window.wx.ready(function () {
          // 发给好友：标题 + 描述 + 缩略图
          window.wx.updateAppMessageShareData({
            title: title, desc: desc, link: link, imgUrl: imgUrl
          });
          // 发到朋友圈：只有标题 + 缩略图（微信限制）
          window.wx.updateTimelineShareData({
            title: title, link: link, imgUrl: imgUrl
          });
        });
      })
      .catch(function () {});   // 拿不到签名就静默退回默认分享
  });
})();
