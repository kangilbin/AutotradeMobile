// 무료 Apple 계정(Personal Team)은 Push Notifications capability 를 지원하지 않아
// expo-notifications 가 넣는 aps-environment 가 있으면 프로비저닝 프로필 생성이 실패한다.
// prebuild 때마다 이 권한을 지운다. 유료 팀으로 바꾸면 app.json 에서 이 플러그인만 제거한다.
//
// mod 는 plugins 배열의 역순으로 실행되므로 app.json 에서 반드시 expo-notifications "앞"에 둔다.
// (뒤에 두면 이 플러그인이 먼저 지우고 expo-notifications 가 다시 넣는다)
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = (config) =>
    withEntitlementsPlist(config, (c) => {
        delete c.modResults['aps-environment'];
        return c;
    });
