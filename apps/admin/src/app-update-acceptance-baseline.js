export const appUpdateBaselineId = "u2care-app-update-v1";

const sampleZip = "UEsDBC0ACAAIAFdtg10AAAAA//////////8BABQALQEAEAAAAAAAAAAAAAAAAAAAAAAACzVyTixKVSgtSEksSVUoTswtyElVyE0tSQTyE7kAUEsHCJFL2IMeAAAAAAAAAB4AAAAAAAAAUEsBAh4DLQAIAAgAV22DXZFL2IMeAAAAHgAAAAEAAAAAAAAAAQAAALARAAAAAC1QSwUGAAAAAAEAAQAvAAAAaQAAAAAA";
const samples = [
  ["2.4.2", "登录与消息体验优化", "android", ["huawei", "honor"], "optional", "0.0.0", "active", "优化登录提示，改进消息列表加载。"],
  ["2.4.2", "首页与版本检查优化", "ios", [], "optional", "0.0.0", "active", "优化首页加载和版本检查反馈。"],
  ["2.4.1", "图片和视频上传优化", "android", ["xiaomi", "oppo", "vivo"], "optional", "0.0.0", "active", "改进相册上传反馈和网络重试提示。"],
  ["2.4.0", "账号安全更新", "android", ["samsung"], "required", null, "terminated", "更新账号安全组件，提高登录稳定性。"],
  ["2.3.9", "个人资料编辑优化", "ios", [], "optional", "2.0.0", "covered", "优化编辑姓名、头像的操作体验。"],
  ["2.3.8", "照护信息展示改进", "android", ["other"], "optional", "2.1.0", "terminated", "统一照护信息布局和网络异常反馈。"],
  ["2.3.7", "家庭留言稳定性更新", "android", ["huawei", "xiaomi"], "required", null, "covered", "优化家庭留言在网络切换时的稳定性。"],
  ["2.3.6", "服务记录查询优化", "ios", [], "required", null, "terminated", "改善服务记录查询和详情返回体验。"],
];

function makeRecords(source, baselineId) {
  const contents = Uint8Array.from(atob(sampleZip), char => char.charCodeAt(0));
  return source.map(([version, title, platform, brands, strategy, minimumSupportedVersion, fixtureState, notes], index) => {
    const fileName = `U2Care-${platform}-${version}.zip`;
    const sampleState = fixtureState === "active" ? "active" : "terminated";
    return { id: `${baselineId}-${index + 1}`, version, title, platform, brands, strategy,
      minimumSupportedVersion, notes, sampleState, sampleBaseline: baselineId, fileName,
      ...(sampleState === "active" ? {} : { publicationState: "terminated", terminationReason: fixtureState === "covered" ? "covered" : "manual" }),
      file: new File([contents], fileName, { type: "application/zip" }),
      createdAt: new Date(Date.UTC(2026, 11, 3, 3, 30 - index)).toISOString() };
  });
}

export const createAppUpdateAcceptanceRecords = () => makeRecords(samples, appUpdateBaselineId);
export const appUpdateHistoryBaselineId = "u2care-app-update-history-v2";
export function createAppUpdateHistorySupplement() {
  return makeRecords([
    ["2.3.5", "图片上传体验改进", "android", ["xiaomi"], "optional", "2.0.0", "covered", "优化图片上传进度反馈。"],
    ["2.3.4", "账号验证流程调整", "android", ["samsung"], "required", null, "terminated", "改善验证码输入反馈。"],
    ["2.3.3", "服务记录列表优化", "ios", [], "optional", "2.0.0", "covered", "改进服务记录列表加载。"],
  ], appUpdateHistoryBaselineId).map((record, index) => ({
    record,
    legacy: { id: `${appUpdateBaselineId}-${[3, 4, 8][index]}`, version: samples[[2, 3, 7][index]][0] },
  }));
}
