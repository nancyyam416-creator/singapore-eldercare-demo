import assert from "node:assert/strict";
import {
  publishSharedCommunityActivityRecommendations,
} from "../../产品理解/90 原型与Mock素材/mock/社区活动推荐共享Mock.js";
import {
  getActivityRecommendationProject,
  getHomePreviewTime,
  readHomeActivityRecommendations,
  toHomeActivityRecommendation,
  toRecommendedActivity,
} from "../src/community-activity-recommendations";
import { createInitialActivationContractState } from "../src/activation-contract";
import { getEligibleRecommendationConfigs, HOME_RECOMMENDATION_CONFIGS } from "../src/home-right-content";

const cookieJar = new Map<string, string>();
const testDocument = {
  get cookie() {
    return Array.from(cookieJar, ([key, value]) => `${key}=${value}`).join("; ");
  },
  set cookie(value: string) {
    const pair = value.split(";")[0];
    const separator = pair.indexOf("=");
    const key = pair.slice(0, separator);
    if (value.includes("max-age=0")) cookieJar.delete(key);
    else cookieJar.set(key, pair.slice(separator + 1));
  },
};
Object.defineProperties(globalThis, {
  document: { value: testDocument },
  window: { value: new EventTarget() },
});

const contract = createInitialActivationContractState();
assert.equal(getActivityRecommendationProject(contract), null);
assert.equal(getActivityRecommendationProject(contract, "COM-001"), "PRJ-001");
contract.device.projectId = "PRJ-002";
assert.equal(getActivityRecommendationProject(contract, "COM-001"), "PRJ-002");
contract.elderly.projectId = "PRJ-001";
assert.equal(getActivityRecommendationProject(contract, "COM-001"), null);

const at = (time: string) => getHomePreviewTime(time, new Date("2026-08-21T02:00:00Z"));
const activity = {
  id: "ACT-TEST", projectId: "PRJ-001", communityId: "COM-001", title: "同源活动详情", location: "社区活动室",
  publishAt: "2026-08-21T08:00", startAt: "2026-08-21T13:30", endAt: "2026-08-21T15:00",
  registrationStartAt: "2026-08-21T10:00", registrationEndAt: "2026-08-21T12:00",
};
const plan = {
  id: "REC-TEST", projectId: "PRJ-001", activityId: activity.id, name: "验收推荐", type: "activity",
  activityRecommendationConfigured: true, enabled: true, displayOrder: 2, durationSeconds: 17,
  startsAt: "2026-08-21T09:00", endsAt: "2026-08-21T16:00",
};
const secondActivity = { ...activity, id: "ACT-TEST-2" };
const secondPlan = { ...plan, id: "REC-TEST-2", activityId: secondActivity.id, displayOrder: 1, durationSeconds: 8 };
const duplicate = { ...plan, id: "REC-TEST-DUPLICATE", displayOrder: 3 };
publishSharedCommunityActivityRecommendations([plan, secondPlan, duplicate], [activity, secondActivity]);

assert.equal(readHomeActivityRecommendations("PRJ-002", at("10:00")).length, 0);
assert.equal(readHomeActivityRecommendations("PRJ-001", at("08:59")).length, 0);
const rows = readHomeActivityRecommendations("PRJ-001", at("10:00"));
assert.deepEqual(rows.map((row) => row.id), [secondPlan.id, plan.id]);
const configs = getEligibleRecommendationConfigs([...HOME_RECOMMENDATION_CONFIGS, ...rows.map(toHomeActivityRecommendation)], at("10:00"), "elder", {});
assert.equal(configs[0]?.activityId, secondActivity.id);
assert.equal(configs[1]?.activityId, activity.id);
assert.equal(configs[1]?.displayDurationMs, 17_000);
assert.equal(toRecommendedActivity(rows[1], at("10:00")).title, activity.title);
assert.equal(toRecommendedActivity(rows[1], at("09:59")).participationUnavailableReason, "参加意向提交尚未开始");
assert.equal(toRecommendedActivity(rows[1], at("10:00")).participationUnavailableReason, undefined);
assert.equal(toRecommendedActivity(rows[1], at("12:00")).participationUnavailableReason, "当前不接受参加意向");
assert.equal(toRecommendedActivity(rows[1], at("13:30")).status, "ongoing");
assert.equal(readHomeActivityRecommendations("PRJ-001", at("15:00")).length, 0);

publishSharedCommunityActivityRecommendations([{ ...plan, enabled: false }, secondPlan], [activity, { ...secondActivity, isOffline: true }]);
assert.equal(readHomeActivityRecommendations("PRJ-001", at("10:00")).length, 0);
console.log("社区活动推荐：社区范围、时钟、顺序去重、详情、报名窗口和撤下通过");
