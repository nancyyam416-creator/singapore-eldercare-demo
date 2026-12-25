import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import activityTaichiCover from "./activity-taichi.svg";
import activitySafetyCover from "./activity-safety.svg";
import activityMusicCover from "./activity-music.svg";
import activityHealthCover from "./activity-health.svg";
import u2gLogo from "./u2g-logo.png";
import communityLifeMock from "../../产品理解/90 原型与Mock素材/mock/社区生活跨端统一Mock.json";
import { communityActivityRecommendationNow, communityActivitySourceBounds, isCommunityActivityRecommendationSource, publishSharedCommunityActivityRecommendations } from "../../产品理解/90 原型与Mock素材/mock/社区活动推荐共享Mock.js";
import { readSharedCommunityAnnouncements, setSharedCommunityAnnouncementStatus, subscribeSharedCommunityAnnouncements, upsertSharedCommunityAnnouncement } from "../../产品理解/90 原型与Mock素材/mock/社区公告共享Mock.js";
import serviceCategoryMock from "../../产品理解/90 原型与Mock素材/mock/特约服务分类统一Mock.json";
import tabletActivationMock from "../../产品理解/90 原型与Mock素材/mock/设备激活跨端统一Mock.json";
import { unifiedCommunities, unifiedServiceCatalog, unifiedServiceCategories, unifiedServiceCategorySettings, writeUnifiedServiceDirectoryRuntime } from "../../产品理解/90 原型与Mock素材/mock/统一服务目录";
import { ensureSharedServiceAssistanceDemoBaseline, getServiceReviewSummary, isFamilyAssistanceRecord, normalizeServiceAssistanceRecord, readSharedServiceAssistanceRecords, subscribeSharedServiceAssistanceRecords } from "../../产品理解/90 原型与Mock素材/mock/服务协助记录共享Mock.js";
import {
  careScriptMockApi,
  formatWeatherLocation,
  getWeatherLocationCompleteness,
  initialCareScripts,
  initialWeatherLocationAudits,
  initialWeatherLocations,
  initialWeatherQueries,
  initialWeatherRegionIntegrations,
  weatherLocationCatalog,
  weatherConditionCatalog,
  weatherMockApi,
} from "./weatherMock";
import { AcceptanceWorkbench } from "./AcceptanceWorkbench";
import { ComponentCenter } from "./ComponentCenter";
import { AdminConfirm, AdminDrawer, AdminModal, AdminToast } from "./AdminOverlay";
import { ProjectAddressPicker } from "./ProjectAddressPicker";
import {
  CommunityMembersPage,
  PlatformRoleManagementPage,
  PlatformUserManagementPage,
  RoleManagementPage,
  UserManagementPage,
  communityMembersStorageKey,
  createCommunityRoles,
  normalizeRoleRecords,
  readCommunityMembers,
  readRoles,
  roleStorageKey,
} from "./CommunityMembers";
import { CommunityStaffDrawer, CommunityStaffPage, initialCommunityStaff } from "./CommunityStaff";
import { LeisureEntertainmentPage, leisureEntertainmentStorageKey, readLeisureEntertainmentEntries } from "./LeisureEntertainment";
import { ServiceCommunicationPage, serviceCommunicationFixture } from "./ServiceCommunication";
import { PlatformTabletDevicesPage } from "./PlatformTabletDevices";
import { TabletOtaPage, tabletOtaStorageKey } from "./TabletOta";
import { FamilyAppUpdatesPage } from "./FamilyAppUpdates";
import { MetricHelp } from "./MetricHelp";
import { AdminTooltip } from "./AdminTooltip";
import { SingleImageUpload } from "./SingleImageUpload";
import { CommunityScopeField } from "./CommunityScopeField";
import { DEFAULT_OFFLINE_POLICY, canFormInactivityConclusion, reconcileDeviceOfflineEvents, validateOfflinePolicy } from "./deviceAlertPolicyEngine";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  ClipboardList,
  FileClock,
  Gamepad2,
  GripVertical,
  HeartHandshake,
  Home,
  Images,
  LayoutDashboard,
  Menu,
  MonitorSmartphone,
  MapPin,
  MessageSquareText,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RadioTower,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";

const u2gPortalUrl = import.meta.env.VITE_U2G_PORTAL_URL || (import.meta.env.DEV ? "http://localhost:53110/" : "/singapore-eldercare-demo/");

const communityMenuGroups = [
  { label: "工作台", items: [
    { key: "overview", label: "运营概览", icon: LayoutDashboard },
    { key: "serviceCommunication", label: "服务沟通", icon: MessageSquareText },
    { key: "recommendations", label: "推荐策略", icon: Sparkles },
  ] },
  {
    label: "老人服务",
    items: [
      { key: "elderly", label: "老人档案", icon: Users },
      { key: "relations", label: "亲属档案", icon: HeartHandshake },
      { key: "emergencyHelp", label: "在线协助", icon: AlertTriangle },
    ],
  },
  {
    label: "服务预约",
    items: [
      { key: "services", label: "服务记录", icon: ClipboardList },
    ],
  },
  {
    label: "社区生活",
    items: [
      { key: "communityAnnouncements", label: "社区公告", icon: MessageSquareText },
      { key: "lifeInformation", label: "生活资讯", icon: BookOpen },
      { key: "communityTopics", label: "社区话题", icon: MessageSquareText },
      { key: "alertItems", label: "警惕事项", icon: AlertTriangle },
      { key: "activities", label: "社区活动", icon: CalendarDays },
      { key: "communityStaff", label: "社区人员", icon: Users },
    ],
  },
  {
    label: "设备与数据",
    items: [
      { key: "tabletDevices", label: "平板设备", icon: MonitorSmartphone },
    ],
  },
  {
    label: "系统管理",
    items: [
      { key: "userManagement", label: "用户管理", icon: Users },
      { key: "roleManagement", label: "角色管理", icon: ShieldCheck },
    ],
  },
  {
    label: "暂时不做",
    items: [
      { key: "elderlyDataDashboard", label: "老人使用分析", icon: Activity },
    ],
  },
];

const platformMenuGroups = [
  { label: "平台工作台", items: [{ key: "platformOverview", label: "平台总览", icon: LayoutDashboard }] },
  {
    label: "社区管理",
    items: [
      { key: "projects", label: "项目与社区", icon: Building2 },
      { key: "platformElderly", label: "老人档案", icon: Users },
      { key: "platformRelations", label: "亲属档案", icon: HeartHandshake },
    ],
  },
  {
    label: "公共能力",
    items: [
      { key: "careScripts", label: "天气关怀话术", icon: MessageSquareText },
      { key: "reminderPolicies", label: "消息推送", icon: Bell },
      { key: "leisureEntertainment", label: "休闲娱乐", icon: Gamepad2 },
    ],
  },
  {
    label: "服务管理",
    items: [
      { key: "serviceCatalog", label: "服务目录", icon: BookOpen },
      { key: "services", label: "服务记录", icon: ClipboardList },
    ],
  },
  {
    label: "设备管理",
    items: [
      { key: "platformTabletDevices", label: "平板设备", icon: MonitorSmartphone },
      { key: "tabletOta", label: "平板 OTA 升级", icon: Upload },
      { key: "deviceAlertPolicies", label: "设备告警策略", icon: SlidersHorizontal },
    ],
  },
  {
    label: "平台管理",
    items: [
      { key: "userManagement", label: "用户管理", icon: Users },
      { key: "roleManagement", label: "角色管理", icon: ShieldCheck },
      { key: "familyAppUpdates", label: "App 更新管理", icon: Upload },
      { key: "logs", label: "操作日志", icon: FileClock },
    ],
  },
];

const allMenuGroups = [...communityMenuGroups, ...platformMenuGroups];
const availableMenuKeys = new Set(allMenuGroups.flatMap((group) => group.items.map((item) => item.key)));
const platformMenuKeys = new Set(platformMenuGroups.flatMap((group) => group.items.map((item) => item.key)));
const communityContentTypeByMenu = {
  communityAnnouncements: "社区公告",
  lifeInformation: "生活资讯",
  alertItems: "警惕事项",
};

const pageMeta = {
  platformOverview: { title: "平台总览", description: "查看全部项目与社区的运行状态和数据范围", add: "" },
  elderlyDataDashboard: { title: "老人使用分析", description: "查看当前社区老人活动情况、屏幕使用、设备数据与趋势分析", add: "" },
  elderly: { title: "老人档案", description: "维护老人基础资料、所属项目与服务关系", add: "新增老人" },
  relations: { title: "亲属档案", description: "查看所有手机号注册用户及其关联的老人", add: "新增联系人" },
  emergencyHelp: { title: "在线协助", description: "跟进老人发起的协助请求、联系情况与处理结果", add: "" },
  serviceCommunication: { title: "服务沟通", description: "查看服务留言、老人查看状态与语音回复", add: "" },
  familyAlbums: { title: "家庭相册", description: "管理照片与视频批次，查看同步、首次查看和喜欢状态", add: "" },
  recommendations: { title: "推荐策略", description: "维护老人端每日推荐内容及自动轮播规则", add: "新增推荐策略" },
  communityAnnouncements: { title: "社区公告", description: "管理当前社区面向老人的公告内容", add: "新增公告" },
  lifeInformation: { title: "生活资讯", description: "管理当前社区面向老人的生活资讯", add: "新增资讯" },
  communityTopics: { title: "社区话题运营", description: "创建和查看当前社区话题，管理一级评论及关闭状态", add: "" },
  alertItems: { title: "警惕事项", description: "管理当前社区面向老人的警惕事项", add: "新增事项" },
  activities: { title: "社区活动", description: "发布活动并跟踪老人参与意向与触达结果", add: "发布活动" },
  communityStaff: { title: "社区人员", description: "维护面向当前社区老人展示的社区人员与服务联系人", add: "新增人员" },
  services: { title: "服务记录", description: "查看服务联系动态、请家人帮忙及后续处理进展", add: "" },
  serviceCatalog: { title: "服务目录", description: "维护老人可查看的服务内容与服务范围", add: "新增服务" },
  tabletDevices: { title: "平板设备", description: "查看平板自动上报、老人绑定和在线状态", add: "" },
  deviceAlertPolicies: { title: "设备告警策略", description: "由平台按社区维护连续无活动与设备离线判断规则", add: "" },
  platformTabletDevices: { title: "平板设备", description: "跨项目查看平板版本、升级进度与执行结果", add: "" },
  tabletOta: { title: "平板 OTA 升级", description: "统一管理平板 ROM 固件与 APK 应用版本，并向指定项目下发升级任务", add: "上传升级包" },
  familyAppUpdates: { title: "App 更新管理" },
  careScripts: { title: "天气关怀话术", description: "按和风天气现象代码分组维护老人端可匹配展示的话术", add: "" },
  reminderPolicies: { title: "消息推送", description: "查看平台固定消息的触发、终止与接收范围", add: "" },
  leisureEntertainment: { title: "休闲娱乐", description: "统一维护所有社区老人端的多个娱乐入口", add: "" },
  projects: { title: "项目与社区", description: "维护老人档案可选择的服务项目和所属社区", add: "新增项目" },
  platformElderly: { title: "老人档案", description: "查看所有社区老人档案及所属社区", add: "" },
  platformRelations: { title: "亲属档案", description: "查看平台注册用户及其老人关联情况", add: "" },
  userManagement: { title: "用户管理", description: "维护后台用户、关联角色和账号状态", add: "新增用户" },
  roleManagement: { title: "角色管理", description: "维护菜单权限、操作权限和数据范围", add: "新增角色" },
  logs: { title: "操作日志", description: "追溯关键业务操作、结果与责任边界", add: "" },
};

const initialPlatformAuditLogs = [
  { id: "LOG-20261023-001", time: "2026-10-23 10:26:18", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "项目与社区", action: "新增", target: "红山社区", summary: "创建社区并配置项目管理员", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "无", after: "社区状态：启用；管理员：王淑芬", failureReason: "" },
  { id: "LOG-20261023-002", time: "2026-10-23 10:18:42", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "项目与社区", action: "编辑", target: "大巴窑社区", summary: "更新社区详细地址和联系人", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "联系人：待补充", after: "联系人：陈志伟；地址：85 Lorong 4 Toa Payoh", failureReason: "" },
  { id: "LOG-20261023-003", time: "2026-10-23 10:02:09", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "项目与社区", action: "停用", target: "宏茂桥社区", summary: "停用社区运营入口", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "状态：启用", after: "状态：停用", failureReason: "" },
  { id: "LOG-20261023-004", time: "2026-10-23 09:56:31", operator: "平台运营", accountRole: "platform.ops / 平台运营员", module: "项目与社区", action: "删除", target: "测试社区", summary: "删除未投入运营的测试社区", result: "失败", client: "10.10.2.22 · Edge / Windows", before: "社区存在 2 位关联老人", after: "无变更", failureReason: "社区存在关联老人，不允许删除" },
  { id: "LOG-20261022-005", time: "2026-10-22 17:42:16", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "平台用户", action: "新增", target: "platform.audit", summary: "创建平台审计用户", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "无", after: "角色：平台运营员；状态：已启用", failureReason: "" },
  { id: "LOG-20261022-006", time: "2026-10-22 16:33:40", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "平台用户", action: "编辑", target: "platform.ops", summary: "更新平台运营用户手机号", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "手机号：+65 9000 1000", after: "手机号：+65 9000 1002", failureReason: "" },
  { id: "LOG-20261022-007", time: "2026-10-22 15:18:05", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "平台用户", action: "停用", target: "platform.temp", summary: "停用临时运营账号", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "状态：已启用", after: "状态：已停用", failureReason: "" },
  { id: "LOG-20261022-008", time: "2026-10-22 14:52:27", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "平台角色", action: "新增", target: "审计查看员", summary: "新增只读审计角色", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "无", after: "菜单：操作日志；操作：查看", failureReason: "" },
  { id: "LOG-20261022-009", time: "2026-10-22 14:20:13", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "平台角色", action: "删除", target: "临时配置员", summary: "删除未被引用的自定义角色", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "状态：已停用；用户数：0", after: "角色已删除", failureReason: "" },
  { id: "LOG-20261022-010", time: "2026-10-22 11:48:56", operator: "平台运营", accountRole: "platform.ops / 平台运营员", module: "天气位置", action: "编辑", target: "新加坡区域接入", summary: "更新天气接入服务状态", result: "成功", client: "10.10.2.22 · Edge / Windows", before: "状态：待校验", after: "状态：有效", failureReason: "" },
  { id: "LOG-20261022-011", time: "2026-10-22 10:35:22", operator: "平台运营", accountRole: "platform.ops / 平台运营员", module: "天气关怀话术", action: "编辑", target: "普通降雨天气关怀话术", summary: "更新普通降雨话术与状态", result: "成功", client: "10.10.2.22 · Edge / Windows", before: "状态：停用", after: "状态：启用；文案已更新", failureReason: "" },
  { id: "LOG-20261021-012", time: "2026-10-21 18:06:44", operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "休闲娱乐", action: "新增", target: "经典音乐入口", summary: "新增老人端娱乐入口并配置白名单", result: "成功", client: "10.10.2.18 · Chrome / macOS", before: "无", after: "状态：启用；白名单：2 条", failureReason: "" },
];

const elderlyPackageCatalog = [
  { value: "mobile_care", label: "手机关怀套餐" },
  { value: "tablet_care", label: "平板关怀套餐" },
  { value: "home_guard", label: "全屋守护套餐" },
  { value: "unconfigured", label: "未配置" },
];
const selectableElderlyPackages = elderlyPackageCatalog.filter((item) => item.value !== "unconfigured");

const getElderlyPackageLabel = (value) => elderlyPackageCatalog.find((item) => item.value === value)?.label || "未配置";

const elderlyRows = [
  {
    name: "陈美玲", id: "SG-E-000128", projectId: "PRJ-001", gender: "女", birthday: "1950-03-18", age: 76,
    phone: "+65 9123 6208", project: "红山社区养老计划", community: "红山社区", packageType: "home_guard",
    streetAddress: "12 Kitchener Link", unitNumber: "#21-06", buildingName: "City Square Residences", postalCode: "207229",
    address: "12 Kitchener Link #21-06 City Square Residences, Singapore 207229", rooms: ["客厅", "卧室", "厨房"], tags: ["独居", "高龄"],
    family: 2, device: "3 / 3 在线",
    emergency: { name: "陈伟强", relation: "儿子", phone: "+65 9881 2036" }, updatedAt: "2026-07-16 10:24",
  },
  {
    name: "黄国强", id: "SG-E-000127", projectId: "PRJ-002", gender: "男", birthday: "1945-11-02", age: 81,
    phone: "+65 9018 3321", project: "大巴窑关怀中心", community: "大巴窑社区", packageType: "tablet_care",
    streetAddress: "85 Lorong 4 Toa Payoh", unitNumber: "#06-112", buildingName: "Toa Payoh View", postalCode: "310085",
    address: "85 Lorong 4 Toa Payoh #06-112 Toa Payoh View, Singapore 310085", rooms: ["客厅", "卧室", "厨房"], tags: ["独居", "设备关注"],
    family: 1, device: "2 / 3 在线",
    emergency: { name: "黄丽芬", relation: "女儿", phone: "+65 9766 4102" }, updatedAt: "2026-07-16 09:42",
  },
  {
    name: "林秀英", id: "SG-E-000126", projectId: "PRJ-003", gender: "女", birthday: "1953-05-26", age: 73,
    phone: "+65 8890 7136", project: "女皇镇乐龄中心", community: "女皇镇社区", packageType: "mobile_care",
    streetAddress: "46 Commonwealth Drive", unitNumber: "#10-127", buildingName: "Commonwealth 10", postalCode: "140046",
    address: "46 Commonwealth Drive #10-127 Commonwealth 10, Singapore 140046", rooms: ["客厅", "主卧", "厨房", "卫生间"], tags: ["慢病关注", "用药提醒"],
    family: 3, device: "4 / 4 在线",
    emergency: { name: "林志明", relation: "儿子", phone: "+65 9332 5771" }, updatedAt: "2026-07-15 18:06",
  },
  {
    name: "王德昌", id: "SG-E-000125", projectId: "PRJ-001", gender: "男", birthday: "1947-08-14", age: 79,
    phone: "", project: "红山社区养老计划", community: "红山社区", packageType: "unconfigured",
    address: "待补充", rooms: [], tags: ["资料待补"],
    family: 2, device: "待安装",
    emergency: { name: "", relation: "", phone: "" }, updatedAt: "2026-07-15 14:18",
  },
  {
    name: "李玉珍", id: "SG-E-000124", projectId: "PRJ-004", gender: "女", birthday: "1942-01-09", age: 84,
    phone: "+65 8227 1645", project: "宏茂桥活跃乐龄中心", community: "宏茂桥社区", packageType: "home_guard",
    streetAddress: "305 Ang Mo Kio Avenue 1", unitNumber: "#11-1161", buildingName: "Teck Ghee Vista", postalCode: "560305",
    address: "305 Ang Mo Kio Avenue 1 #11-1161 Teck Ghee Vista, Singapore 560305", rooms: ["客厅", "卧室", "厨房"], tags: ["高龄", "家庭同住"],
    family: 1, device: "3 / 3 在线",
    emergency: { name: "李惠珍", relation: "女儿", phone: "+65 9188 0427" }, updatedAt: "2026-07-14 16:35",
  },
  {
    name: "周阿顺", id: "SG-E-000123", projectId: "PRJ-002", gender: "男", birthday: "1949-06-30", age: 77,
    phone: "+65 8660 2941", project: "大巴窑关怀中心", community: "大巴窑社区", packageType: "unconfigured",
    streetAddress: "123 Lorong 1 Toa Payoh", unitNumber: "#04-308", buildingName: "Toa Payoh Vista", postalCode: "310123",
    address: "123 Lorong 1 Toa Payoh #04-308 Toa Payoh Vista, Singapore 310123", rooms: ["客厅", "卧室", "玄关"], tags: ["待回访"],
    family: 2, device: "3 / 3 在线",
    emergency: { name: "周慧敏", relation: "女儿", phone: "+65 9712 8560" }, updatedAt: "2026-07-12 11:20",
  },
];

const relativeAccounts = [
  { id: "RU-00031", name: "陈伟强", phone: "+65 9881 2036", status: "正常", registeredAt: "2026-06-18 09:42", lastActive: "今天 10:26", links: [{ elderlyId: "SG-E-000128", relation: "儿子" }] },
  { id: "RU-00030", name: "黄丽芬", phone: "+65 9766 4102", status: "正常", registeredAt: "2026-06-20 14:18", lastActive: "今天 09:35", links: [{ elderlyId: "SG-E-000127", relation: "女儿" }] },
  { id: "RU-00029", name: "林志明", phone: "+65 9332 5771", status: "正常", registeredAt: "2026-06-22 18:06", lastActive: "昨天 21:12", links: [{ elderlyId: "SG-E-000126", relation: "儿子" }, { elderlyId: "SG-E-000124", relation: "外甥" }] },
  { id: "RU-00028", name: "李惠珍", phone: "+65 9188 0427", status: "正常", registeredAt: "2026-06-25 11:20", lastActive: "今天 08:16", links: [{ elderlyId: "SG-E-000124", relation: "女儿" }] },
  { id: "RU-00027", name: "周慧敏", phone: "+65 9712 8560", status: "正常", registeredAt: "2026-07-01 16:38", lastActive: "07-16 19:40", links: [{ elderlyId: "SG-E-000123", relation: "女儿" }] },
  { id: "RU-00026", name: "王建国", phone: "+65 8603 2918", status: "正常", registeredAt: "2026-07-12 10:05", lastActive: "今天 11:02", links: [] },
  { id: "RU-00025", name: "赵雅雯", phone: "+65 8156 7702", status: "正常", registeredAt: "2026-07-15 15:26", lastActive: "尚未登录", links: [] },
];

const initialProjects = [
  { id: "PRJ-001", name: "红山社区", country: "新加坡", city: "新加坡", district: "Bukit Merah", address: "12 Bukit Merah View", timezone: "Asia/Singapore (UTC+8)", contact: "王淑芬", phone: "+65 6123 8801", status: "启用" },
  { id: "PRJ-002", name: "大巴窑社区", country: "新加坡", city: "新加坡", district: "Toa Payoh", address: "85 Lorong 4 Toa Payoh", timezone: "Asia/Singapore (UTC+8)", contact: "陈志伟", phone: "+65 6258 1902", status: "启用" },
  { id: "PRJ-003", name: "女皇镇社区", country: "新加坡", city: "新加坡", district: "Queenstown", address: "46 Commonwealth Drive", timezone: "Asia/Singapore (UTC+8)", contact: "林美芳", phone: "+65 6472 3306", status: "启用" },
  { id: "PRJ-004", name: "宏茂桥社区", country: "新加坡", city: "新加坡", district: "Ang Mo Kio", address: "305 Ang Mo Kio Avenue 1", timezone: "Asia/Singapore (UTC+8)", contact: "黄国民", phone: "", status: "启用" },
];

const communityContentTypes = ["社区公告", "生活资讯", "警惕事项"];
const communityContentMockNow = "2026-08-27 10:00";
const legacySafetyNews = [
  { id: "SAF-001", projectId: "PRJ-001", type: "警惕事项", title: "警惕冒充银行客服诈骗", description: "银行工作人员不会通过电话索取密码或验证码。", content: "近期出现冒充银行客服，以账户异常为由索取验证码的诈骗行为。请勿向陌生人提供银行卡信息、密码或短信验证码。", cover: "", source: "红山社区服务站", audience: "当前社区全部老人", publishAt: "2026-08-20 08:00", validUntil: "2026-09-20 23:59", displayOrder: 1, status: "已发布", updatedAt: "2026-08-20 08:00" },
  { id: "SAF-002", projectId: "PRJ-001", type: "生活资讯", title: "雨季居家防滑注意事项", description: "及时清理积水，重点检查卫生间和玄关。", content: "雨季地面容易湿滑，请及时擦干玄关、厨房和卫生间积水，穿着防滑鞋，并保持夜间照明充足。", cover: "", source: "红山社区健康组", audience: "当前社区全部老人", publishAt: "2026-08-21 09:00", validUntil: "2026-09-30 23:59", displayOrder: 2, status: "已发布", updatedAt: "2026-08-21 09:00" },
  { id: "SAF-005", projectId: "PRJ-001", type: "社区公告", title: "周三公共区域清洁安排", description: "上午十点前完成走廊清洁，请注意避让作业区域。", content: "本周三上午将进行公共走廊和活动室清洁，作业期间部分区域临时封闭，请按照现场指引通行。", cover: "", source: "红山社区运营组", audience: "当前社区全部老人", publishAt: "2026-08-24 08:00", validUntil: "2026-08-27 18:00", displayOrder: 1, status: "已发布", updatedAt: "2026-08-23 16:30" },
  { id: "SAF-007", projectId: "PRJ-001", type: "警惕事项", title: "雨天外出注意台阶积水", description: "雨天出行提示，外出时请放慢脚步。", content: "近期午后阵雨较多，社区入口台阶可能短时积水，建议外出时穿防滑鞋并使用扶手。", cover: "", source: "红山社区服务站", audience: "当前社区全部老人", publishAt: "2026-08-10 08:00", validUntil: "2026-08-20 23:59", displayOrder: 4, status: "已发布", updatedAt: "2026-08-10 08:00" },
  { id: "SAF-008", projectId: "PRJ-001", type: "生活资讯", title: "午后补水小提示", description: "该生活资讯已停止继续展示。", content: "天气炎热时请少量多次饮水，如有身体不适请及时联系家人或社区人员。", cover: "", source: "红山社区健康组", audience: "当前社区全部老人", publishAt: "2026-08-12 09:00", validUntil: "2026-09-12 23:59", displayOrder: 5, status: "已停用", updatedAt: "2026-08-22 15:10" },
  { id: "SAF-003", projectId: "PRJ-002", type: "社区公告", title: "社区维修工程通知", description: "公共区域照明维护，请按现场指引绕行。", content: "大巴窑关怀中心公共区域将进行照明维护，施工期间请老人注意绕行，并听从现场工作人员指引。", cover: "", source: "大巴窑社区运营组", audience: "当前社区全部老人", publishAt: "2026-08-22 08:00", validUntil: "2026-08-28 18:00", displayOrder: 1, status: "已发布", updatedAt: "2026-08-22 08:00" },
  { id: "SAF-004", projectId: "PRJ-002", type: "警惕事项", title: "陌生人上门服务核验指南", description: "无法核验身份时，不开门、不转账。", content: "如有陌生人自称维修、送货或社区工作人员上门，请先通过官方电话核验身份。", cover: "", source: "大巴窑社区服务站", audience: "当前社区全部老人", publishAt: "2026-08-18 08:00", validUntil: "2026-09-18 23:59", displayOrder: 2, status: "已发布", updatedAt: "2026-08-18 08:00" },
];

function getCommunityContentStatus(record) {
  if (record.status === "已停用" || record.status === "未发布" || record.publishAt > communityContentMockNow) return "已停用";
  return "已发布";
}

function isCommunityContentAvailable(record) {
  if (getCommunityContentStatus(record) !== "已发布") return false;
  return !record.validUntil || record.validUntil >= communityContentMockNow;
}

const initialServiceCategories = unifiedServiceCategories.map((category) => ({
  ...category,
  status: category.status === "enabled" ? "启用" : "已停用",
  availableServiceCount: 0,
}));

const serviceProviderPhones = {
  "SRV-001": "+65 6273 2288",
  "SRV-003": "+65 6291 6608",
  "SRV-005": "+65 6275 1188",
  "SRV-007": "+65 6256 7288",
  "SRV-009": "+65 6282 1133",
  "SRV-101": "+65 6258 1902",
  "SRV-104": "+65 6256 3310",
};

const canonicalElderServiceCatalog = unifiedServiceCatalog;

const normalizeServiceItem = (item, serviceId, index) => ({
  id: item?.id || `${serviceId || "service"}-item-${index + 1}`,
  legacyServiceId: item?.legacyServiceId || "",
  name: item?.name || `服务内容 ${index + 1}`,
  content: item?.content || "",
  priceText: item?.priceText || "",
});

function normalizeServiceCatalogItem(service) {
  const { slots: _slots, ...record } = service;
  const serviceItems = Array.isArray(service.serviceItems) && service.serviceItems.length
    ? service.serviceItems.map((item, index) => normalizeServiceItem(item, service.id, index))
    : [normalizeServiceItem({ name: service.name, content: service.serviceContent, priceText: service.priceRange, legacyServiceId: service.id }, service.id, 0)];
  return {
    ...record,
    legacyServiceIds: service.legacyServiceIds || [],
    categoryId: service.categoryId || service.categoryCode || null,
    categoryCode: service.categoryId || service.categoryCode || "",
    category: service.categoryName || service.category || "",
    serviceItems,
    serviceContent: serviceItems.map((item) => item.content).filter(Boolean).join("\n"),
    priceRange: [...new Set(serviceItems.map((item) => item.priceText).filter(Boolean))].join(" / "),
    description: service.description || "电话咨询服务",
    providerPhone: service.providerPhone || serviceProviderPhones[service.id] || "+65 6000 0000",
    status: service.status === "disabled" || service.status === "停用" ? "停用" : "启用",
    updatedAt: service.updatedAt || serviceCategoryMock.mockNow.slice(0, 16).replace("T", " "),
  };
}

const migrateServiceCatalogCollection = (records) => {
  const savedRecords = Array.isArray(records) ? records : [];
  const canonicalIds = new Set(canonicalElderServiceCatalog.flatMap((service) => [service.id, ...(service.legacyServiceIds || [])]));
  const migratedCanonical = canonicalElderServiceCatalog.map((canonical) => {
    const savedParent = savedRecords.find((record) => record.id === canonical.id);
    if (Array.isArray(savedParent?.serviceItems) && savedParent.serviceItems.length) {
      return normalizeServiceCatalogItem({ ...canonical, ...savedParent, id: canonical.id, legacyServiceIds: canonical.legacyServiceIds });
    }
    const serviceItems = canonical.serviceItems.map((item, index) => {
      const legacy = savedRecords.find((record) => record.id === (item.legacyServiceId || canonical.id));
      return normalizeServiceItem({
        ...item,
        name: legacy?.name || item.name,
        content: legacy?.serviceContent || item.content,
        priceText: legacy?.priceRange || item.priceText,
      }, canonical.id, index);
    });
    const retainedFields = savedParent ? {
      coverageMode: savedParent.coverageMode,
      coverageCommunityIds: savedParent.coverageCommunityIds,
      provider: savedParent.provider,
      providerPhone: savedParent.providerPhone,
      businessHours: savedParent.businessHours,
      precautions: savedParent.precautions,
      coverImage: savedParent.coverImage,
      detailImages: savedParent.detailImages,
      status: savedParent.status,
      updatedAt: savedParent.updatedAt,
    } : {};
    return normalizeServiceCatalogItem({ ...canonical, ...retainedFields, serviceItems });
  });
  const customServices = savedRecords.filter((record) => !canonicalIds.has(record.id)).map(normalizeServiceCatalogItem);
  return [...migratedCanonical, ...customServices];
};

const initialServiceCatalog = migrateServiceCatalogCollection(canonicalElderServiceCatalog);

const initialTabletDevices = [
  { id: "TAB-SG-20260031", projectId: "PRJ-001", sn: "SN-TAB-260031", model: "U2G Home 14", currentVersion: "v2.5.3", romVersion: "v1.5.0", apkVersion: "v2.1.0", versionStatus: "待更新", networkType: "Wi-Fi", ipAddress: "192.168.10.31", operator: "赵亚男", bindingStatus: "已绑定", onlineStatus: "在线", boundElderlyId: "SG-E-000128", boundAt: "2026-07-02 10:18", lastOnline: "2 分钟前", usageRecords: [{ id: "USE-20261026-001", type: "完成提醒", occurredAt: "2026-10-26 08:12", valid: true }] },
  { id: "TAB-SG-20260030", projectId: "PRJ-002", sn: "SN-TAB-260030", model: "U2G Home 14", currentVersion: "v2.6.0", romVersion: "v1.6.0", apkVersion: "v2.2.0", versionStatus: "已最新", networkType: "Wi-Fi", ipAddress: "192.168.10.30", operator: "张文杰", bindingStatus: "已绑定", onlineStatus: "在线", boundElderlyId: "SG-E-000126", boundAt: "2026-06-28 15:40", lastOnline: "5 分钟前", usageRecords: [{ id: "USE-20261026-002", type: "拨打服务咨询电话", occurredAt: "2026-10-26 09:20", valid: true }] },
  { id: "TAB-SG-20260029", projectId: "PRJ-003", sn: "SN-TAB-260029", model: "U2G Home 14", currentVersion: "v2.4.8", romVersion: "v1.4.8", apkVersion: "v2.0.8", versionStatus: "待更新", networkType: "有线", ipAddress: "192.168.10.29", operator: "赵亚男", bindingStatus: "已绑定", onlineStatus: "离线", boundElderlyId: "SG-E-000127", boundAt: "2026-06-25 09:32", lastOnline: "4 小时前", usageRecords: [{ id: "USE-20261026-003", type: "使用休闲娱乐", occurredAt: "2026-10-26 07:45", valid: true }] },
  { id: "TAB-SG-20260032", projectId: "", sn: "SN-TAB-260032", model: "U2G Home 14", currentVersion: "v2.6.0", romVersion: "v1.6.0", apkVersion: "v2.2.0", versionStatus: "已最新", networkType: "", ipAddress: "", operator: "", bindingStatus: "待绑定", onlineStatus: "离线", boundElderlyId: null, boundAt: "", lastOnline: "尚未上线" },
  { id: "TAB-SG-20260033", projectId: "", sn: "SN-TAB-260033", model: "U2G Home 14", currentVersion: "v2.6.0", romVersion: "v1.5.0", apkVersion: "v2.1.0", versionStatus: "待更新", networkType: "有线", ipAddress: "192.168.10.33", operator: "", bindingStatus: "待绑定", onlineStatus: "离线", boundElderlyId: null, boundAt: "", lastOnline: "尚未上线" },
];

const initialFamilyRelations = [
  { id: "FREL-001", elderlyId: "SG-E-000128", name: "陈伟强", phone: "+65 9881 2036", relation: "儿子", boundAt: "2026-07-20 09:28", status: "正常" },
  { id: "FREL-002", elderlyId: "SG-E-000128", name: "陈丽华", phone: "+65 9336 1842", relation: "女儿", boundAt: "2026-07-26 18:12", status: "正常" },
  { id: "FREL-003", elderlyId: "SG-E-000127", name: "黄丽芳", phone: "+65 9766 4102", relation: "女儿", boundAt: "2026-07-12 16:40", status: "正常" },
  { id: "FREL-004", elderlyId: "SG-E-000126", name: "林志明", phone: "+65 9332 5771", relation: "儿子", boundAt: "2026-07-08 11:05", status: "正常" },
  { id: "FREL-005", elderlyId: "SG-E-000128", name: "陈美芳", phone: "+65 8123 6640", relation: "侄女", boundAt: "2026-06-18 14:22", status: "已解除" },
];

const initialSensorDevices = [
  { id: "SEN-SG-000031", sn: "SN-A20-88931", name: "客厅活动感知器", model: "U2G Motion S1", elderlyId: "SG-E-000128", room: "客厅", installStatus: "已安装", onlineStatus: "在线", lastReport: "2 分钟前", lastActivity: "今天 10:42", signal: "良好", installer: "赵亚男", installedAt: "2026-07-02 11:05" },
  { id: "SEN-SG-000032", sn: "SN-A20-88932", name: "卧室活动感知器", model: "U2G Motion S1", elderlyId: "SG-E-000128", room: "卧室", installStatus: "已安装", onlineStatus: "在线", lastReport: "6 分钟前", lastActivity: "今天 10:31", signal: "良好", installer: "赵亚男", installedAt: "2026-07-02 11:18" },
  { id: "SEN-SG-000033", sn: "SN-A20-88933", name: "厨房活动感知器", model: "U2G Motion S1", elderlyId: "SG-E-000128", room: "厨房", installStatus: "已安装", onlineStatus: "在线", lastReport: "9 分钟前", lastActivity: "今天 10:28", signal: "良好", installer: "赵亚男", installedAt: "2026-07-02 11:32" },
  { id: "SEN-SG-000027", sn: "SN-A18-77302", name: "客厅活动感知器", model: "U2G Motion S1", elderlyId: "SG-E-000127", room: "客厅", installStatus: "已安装", onlineStatus: "在线", lastReport: "4 分钟前", lastActivity: "今天 10:36", signal: "良好", installer: "陈志伟", installedAt: "2026-06-25 10:10" },
  { id: "SEN-SG-000028", sn: "SN-A18-77303", name: "卧室活动感知器", model: "U2G Motion S1", elderlyId: "SG-E-000127", room: "卧室", installStatus: "已安装", onlineStatus: "在线", lastReport: "11 分钟前", lastActivity: "今天 10:22", signal: "一般", installer: "陈志伟", installedAt: "2026-06-25 10:24" },
  { id: "SEN-SG-000029", sn: "SN-A18-77304", name: "厨房活动感知器", model: "U2G Motion S1", elderlyId: "SG-E-000127", room: "厨房", installStatus: "已安装", onlineStatus: "离线", lastReport: "4 小时前", lastActivity: "今天 06:18", signal: "未连接", installer: "陈志伟", installedAt: "2026-06-25 10:38" },
  { id: "SEN-SG-000021", sn: "SN-A22-93010", name: "客厅活动感知器", model: "U2G Motion S2", elderlyId: "SG-E-000126", room: "客厅", installStatus: "已安装", onlineStatus: "在线", lastReport: "1 分钟前", lastActivity: "今天 10:44", signal: "良好", installer: "张文杰", installedAt: "2026-06-28 16:15" },
  { id: "SEN-SG-000022", sn: "SN-A22-93011", name: "主卧活动感知器", model: "U2G Motion S2", elderlyId: "SG-E-000126", room: "主卧", installStatus: "已安装", onlineStatus: "在线", lastReport: "7 分钟前", lastActivity: "今天 10:33", signal: "良好", installer: "张文杰", installedAt: "2026-06-28 16:28" },
];

const dailyRoomActivity = {
  "SG-E-000128": [
    { room: "卧室", start: "06:42", end: "07:15" },
    { room: "厨房", start: "07:24", end: "07:46" },
    { room: "客厅", start: "08:03", end: "09:18" },
    { room: "卧室", start: "09:32", end: "09:51" },
    { room: "厨房", start: "10:12", end: "10:29" },
    { room: "客厅", start: "10:34", end: "10:47" },
    { room: "客厅", start: "12:16", end: "13:08" },
    { room: "卧室", start: "14:22", end: "15:06" },
  ],
  "SG-E-000127": [
    { room: "卧室", start: "07:08", end: "07:42" },
    { room: "客厅", start: "08:01", end: "09:36" },
    { room: "厨房", start: "10:05", end: "10:28" },
    { room: "客厅", start: "12:10", end: "13:22" },
    { room: "卧室", start: "14:18", end: "15:02" },
    { room: "客厅", start: "16:14", end: "17:45" },
  ],
  "SG-E-000126": [
    { room: "主卧", start: "06:26", end: "07:04" },
    { room: "厨房", start: "07:18", end: "07:51" },
    { room: "客厅", start: "08:12", end: "10:06" },
    { room: "主卧", start: "11:34", end: "12:16" },
    { room: "客厅", start: "14:02", end: "16:28" },
  ],
};

const initialGlobalInactivityRule = { enabled: true, thresholdHours: 3, startTime: "08:00", endTime: "22:00" };
const defaultInactivityState = { status: "当前正常", history: [] };

const initialInactivityRules = {
  "SG-E-000128": {
    enabled: true, thresholdHours: 3, startTime: "08:00", endTime: "22:00", status: "当前正常",
    history: [{ id: "IR-0001", triggeredAt: "2026-07-16 18:24", lastActivity: "客厅 · 15:20", duration: "3 小时 04 分", status: "已恢复", recoveredAt: "18:42" }],
  },
  "SG-E-000127": {
    enabled: true, thresholdHours: 3, startTime: "08:00", endTime: "22:00", status: "待关注",
    history: [{ id: "IR-0002", triggeredAt: "今天 14:36", lastActivity: "卧室 · 11:31", duration: "3 小时 05 分", status: "待关注", recoveredAt: "—" }],
  },
};

const initialReminders = [
  { id: "REM-000101", elderlyId: "SG-E-000128", type: "用药提醒", title: "早间降压药", date: "2026-07-30", time: "08:00", repeat: "每天", dosage: "1 片", usage: "早餐后服用", note: "", createdBy: "赵亚男", createdAt: "2026-07-18 10:24", updatedBy: "赵亚男", updatedAt: "2026-07-28 16:10", occurrences: [{ id: "OCC-101-01", date: "2026-07-29", time: "08:00", status: "已完成", resultAt: "2026-07-29 08:12" }, { id: "OCC-101-02", date: "2026-07-30", time: "08:00", status: "未到时间", resultAt: "—" }] },
  { id: "REM-000102", elderlyId: "SG-E-000126", type: "日常提醒", title: "社区体检", date: "2026-07-29", time: "09:30", repeat: "仅一次", note: "携带身份证和既往病历", createdBy: "张文杰", createdAt: "2026-07-20 15:16", updatedBy: "张文杰", updatedAt: "2026-07-20 15:16", deleteFailureOnce: true, occurrences: [{ id: "OCC-102-01", date: "2026-07-29", time: "09:30", status: "待完成", resultAt: "—" }] },
  { id: "REM-000103", elderlyId: "SG-E-000127", type: "用药提醒", title: "晚间用药", date: "2026-07-28", time: "20:00", repeat: "每天", dosage: "", usage: "睡前服用", note: "", createdBy: "赵亚男", createdAt: "2026-07-21 09:42", updatedBy: "赵亚男", updatedAt: "2026-07-27 09:20", occurrences: [{ id: "OCC-103-01", date: "2026-07-27", time: "20:00", status: "未确认", resultAt: "—" }, { id: "OCC-103-02", date: "2026-07-28", time: "20:00", status: "已过期", resultAt: "—" }] },
  { id: "REM-000104", elderlyId: "SG-E-000124", type: "日常提醒", title: "与女儿视频通话", date: "2026-07-31", time: "19:00", repeat: "每周四", note: "每周四视频通话", createdBy: "赵亚男", createdAt: "2026-07-22 11:08", updatedBy: "赵亚男", updatedAt: "2026-07-22 11:08", occurrences: [{ id: "OCC-104-01", date: "2026-07-31", time: "19:00", status: "未到时间", resultAt: "—" }] },
  { id: "REM-000105", elderlyId: "SG-E-000128", type: "日常提醒", title: "晚间测量血压", date: "2026-07-26", time: "20:30", repeat: "每天", note: "测量后记录结果", createdBy: "赵亚男", createdAt: "2026-07-24 09:15", updatedBy: "赵亚男", updatedAt: "2026-07-25 10:20", deletedBy: "赵亚男", deletedAt: "2026-07-28 17:05", stoppedFutureCount: 1, occurrences: [{ id: "OCC-105-01", date: "2026-07-26", time: "20:30", status: "已完成", resultAt: "2026-07-26 20:36" }, { id: "OCC-105-02", date: "2026-07-27", time: "20:30", status: "未确认", resultAt: "—" }] },
];

const emergencyAssistanceStatuses = ["待接听", "处理中", "已完成"];

const initialEmergencyHelpEvents = [
  {
    id: "SOS-20260728001", elderlyId: "SG-E-000128", startedAt: "2026-07-28 09:42:18", sourceDevice: "客厅平板", sourceDeviceId: "TAB-SG-20260031",
    status: "处理中", handler: "赵亚男", result: "呼叫中心已与老人建立通话，正在持续处理；子女通知状态已同步。", childrenContacted: true, completedAt: "", completedBy: "",
    callCenter: { status: "已接听", lastAttemptAt: "2026-07-28 09:42:22", answeredAt: "2026-07-28 09:42:24", callbackAt: "", agent: "呼叫中心 01", result: "已与老人建立通话，确认老人意识清醒，正在持续处理。", note: "老人当时意识清醒，能正常沟通；坐席已告知其保持电话畅通。" },
    notifications: [
      { id: "SOS-N-001", recipientType: "子女", name: "陈伟强", relation: "儿子", phone: "+65 9881 2036", deliveryStatus: "已送达", viewedAt: "2026-07-28 09:43:05", contactStatus: "已联系", contactedAt: "2026-07-28 09:46:20", retryCount: 0, failureReason: "", lastAttemptAt: "2026-07-28 09:42:26" },
      { id: "SOS-N-002", recipientType: "子女", name: "陈丽华", relation: "女儿", phone: "+65 8123 7701", deliveryStatus: "发送失败", viewedAt: "", contactStatus: "未联系", contactedAt: "", retryCount: 2, failureReason: "推送通道暂时不可用", lastAttemptAt: "2026-07-28 09:44:12" },
    ],
    timeline: [
      { time: "09:42:18", title: "老人发起在线协助", detail: "由客厅平板长按协助按钮发起，系统同步呼叫呼叫中心并通知全部已绑定子女" },
      { time: "09:42:24", title: "呼叫中心已接听", detail: "呼叫中心 01 接听并由赵亚男负责处理" },
      { time: "09:43:05", title: "子女已查看", detail: "陈伟强已查看通知，当前仅同步知情进度" },
      { time: "09:44:12", title: "部分通知失败", detail: "陈丽华的通知发送失败，不影响事件继续由呼叫中心处理" },
    ],
  },
  {
    id: "SOS-20260728002", elderlyId: "SG-E-000127", startedAt: "2026-07-28 08:16:42", sourceDevice: "卧室协助按钮", sourceDeviceId: "SOS-BTN-00027",
    status: "待接听", handler: "张文杰", result: "", childrenContacted: false, completedAt: "", completedBy: "",
    callCenter: { status: "待回拨", lastAttemptAt: "2026-07-28 08:16:48", answeredAt: "", callbackAt: "", agent: "呼叫中心 02", result: "", note: "" },
    notifications: [{ id: "SOS-N-003", recipientType: "子女", name: "黄丽芬", relation: "女儿", phone: "+65 9766 4102", deliveryStatus: "已送达", viewedAt: "2026-07-28 08:18:03", contactStatus: "未联系", contactedAt: "", retryCount: 0, failureReason: "", lastAttemptAt: "2026-07-28 08:16:50" }],
    timeline: [
      { time: "08:16:42", title: "老人发起在线协助", detail: "由卧室协助按钮发起，系统同步呼叫呼叫中心并通知已绑定子女" },
      { time: "08:17:18", title: "呼叫中心未接通", detail: "首次呼叫无人接听，事件已进入待回拨队列" },
      { time: "08:18:03", title: "子女已查看", detail: "黄丽芬已查看通知，尚未确认联系老人" },
    ],
  },
  {
    id: "SOS-20260728003", elderlyId: "SG-E-000126", startedAt: "2026-07-28 07:35:10", sourceDevice: "客厅平板", sourceDeviceId: "TAB-SG-20260030",
    status: "已完成", handler: "赵亚男", result: "确认由老人误触，无需继续协助。", childrenContacted: true, completedAt: "2026-07-28 07:41:28", completedBy: "赵亚男",
    callCenter: { status: "已接听", lastAttemptAt: "2026-07-28 07:35:15", answeredAt: "2026-07-28 07:35:18", callbackAt: "", agent: "呼叫中心 01" },
    notifications: [{ id: "SOS-N-004", recipientType: "子女", name: "林志明", relation: "儿子", phone: "+65 9332 5771", deliveryStatus: "已送达", viewedAt: "2026-07-28 07:37:16", contactStatus: "已联系", contactedAt: "2026-07-28 07:39:05", retryCount: 0, failureReason: "", lastAttemptAt: "2026-07-28 07:35:19" }],
    timeline: [
      { time: "07:35:10", title: "老人发起在线协助", detail: "由客厅平板长按协助按钮发起" },
      { time: "07:35:18", title: "呼叫中心已接听", detail: "通话中确认老人误触" },
      { time: "07:41:28", title: "事件已取消", detail: "赵亚男记录处理结果并结束本次误触事件" },
    ],
  },
  {
    id: "SOS-20260727004", elderlyId: "SG-E-000124", startedAt: "2026-07-27 19:22:06", sourceDevice: "客厅平板", sourceDeviceId: "TAB-SG-20260032",
    status: "已完成", handler: "张文杰", result: "女儿已到达老人住所并继续陪同。", childrenContacted: true, completedAt: "2026-07-27 19:46:35", completedBy: "张文杰",
    callCenter: { status: "回拨成功", lastAttemptAt: "2026-07-27 19:25:10", answeredAt: "", callbackAt: "2026-07-27 19:25:10", agent: "呼叫中心 02", result: "已确认老人安全，女儿已到达住所陪同。", note: "呼叫中心已提醒家属继续观察老人状态。\n如出现意识不清或身体不适，请立即再次发起在线协助。" },
    childResult: { status: "已同步", resultSummary: "女儿已到达老人住所并继续陪同。", callCenterNote: "呼叫中心已提醒家属继续观察老人状态。\n如出现意识不清或身体不适，请立即再次发起在线协助。", publishedAt: "2026-07-27 19:46:35" },
    notifications: [{ id: "SOS-N-005", recipientType: "子女", name: "李惠珍", relation: "女儿", phone: "+65 9188 0427", deliveryStatus: "已送达", viewedAt: "2026-07-27 19:23:44", contactStatus: "已联系", contactedAt: "2026-07-27 19:28:16", retryCount: 0, failureReason: "", lastAttemptAt: "2026-07-27 19:22:15" }],
    timeline: [
      { time: "19:22:06", title: "老人发起在线协助", detail: "由客厅平板长按协助按钮发起" },
      { time: "19:22:15", title: "子女通知已送达", detail: "在线协助信息已送达李惠珍" },
      { time: "19:23:44", title: "子女已查看", detail: "李惠珍已查看本次在线协助进度" },
      { time: "19:25:10", title: "呼叫中心回拨成功", detail: "确认老人需要家人陪同" },
      { time: "19:46:35", title: "呼叫中心提交处理结果", detail: "张文杰完成事件，处理结果已同步给已绑定子女" },
    ],
  },
  {
    id: "SOS-20260728005", elderlyId: "SG-E-000128", startedAt: "2026-07-28 10:05:30", sourceDevice: "客厅平板", sourceDeviceId: "TAB-SG-20260031",
    status: "待接听", handler: "待分配", result: "", childrenContacted: false, completedAt: "", completedBy: "",
    callCenter: { status: "待接听", lastAttemptAt: "2026-07-28 10:05:31", answeredAt: "", callbackAt: "", agent: "待分配" },
    notifications: [{ id: "SOS-N-006", recipientType: "子女", name: "陈伟强", relation: "儿子", phone: "+65 9881 2036", deliveryStatus: "已送达", viewedAt: "", contactStatus: "未联系", contactedAt: "", retryCount: 0, failureReason: "", lastAttemptAt: "2026-07-28 10:05:34" }],
    timeline: [{ time: "10:05:30", title: "老人发起在线协助", detail: "系统正在呼叫呼叫中心，并已向全部已绑定子女发送通知" }],
  },
  {
    id: "SOS-20260728006", elderlyId: "SG-E-000127", startedAt: "2026-07-28 06:58:12", sourceDevice: "卧室协助按钮", sourceDeviceId: "SOS-BTN-00027",
    status: "处理中", handler: "赵亚男", result: "老人反馈卧室协助按钮偶发无响应，需要安排人员检查设备。", childrenContacted: true, completedAt: "", completedBy: "",
    callCenter: { status: "回拨成功", lastAttemptAt: "2026-07-28 07:05:08", answeredAt: "", callbackAt: "2026-07-28 07:05:08", agent: "呼叫中心 01" },
    notifications: [{ id: "SOS-N-007", recipientType: "子女", name: "黄丽芬", relation: "女儿", phone: "+65 9766 4102", deliveryStatus: "已送达", viewedAt: "2026-07-28 07:01:20", contactStatus: "已联系", contactedAt: "2026-07-28 07:08:42", retryCount: 0, failureReason: "", lastAttemptAt: "2026-07-28 06:58:20" }],
    timeline: [
      { time: "06:58:12", title: "老人发起在线协助", detail: "由卧室协助按钮发起" },
      { time: "07:05:08", title: "呼叫中心回拨成功", detail: "老人反馈设备偶发无响应" },
      { time: "07:08:42", title: "子女已查看", detail: "黄丽芬已查看本次在线协助进度" },
      { time: "07:12:30", title: "处理记录已更新", detail: "赵亚男安排后续设备检查" },
    ],
  },
];

function normalizeEmergencyAssistanceEvent(event) {
  const { assistanceType: _removedAssistanceType, ...baseEvent } = event;
  const initialEvent = initialEmergencyHelpEvents.find((item) => item.id === event.id);
  const initialCallCenter = initialEvent?.callCenter || {};
  const initialChildResult = initialEvent?.childResult || {};
  const persistedChildResult = event.childResult || {};
  const timelineSource = initialChildResult.status === "已同步" ? initialEvent.timeline : (event.timeline || []);
  const normalizeCopy = (value) => String(value || "")
    .replaceAll("紧急求助", "在线协助")
    .replaceAll("紧急呼叫", "在线协助")
    .replaceAll("紧急协助", "在线协助")
    .replaceAll("求助按钮", "协助按钮")
    .replaceAll("求助详情", "协助详情")
    .replaceAll("求助事件", "协助事件")
    .replaceAll("正在联系未收到通知的女儿，儿子已知情并协同处理。", "呼叫中心已与老人建立通话，正在持续处理；子女通知状态已同步。")
    .replaceAll("已与老人建立通话，确认需要联系家人协同处理。", "已与老人建立通话，确认老人意识清醒，正在持续处理。")
    .replaceAll("随后确认可以协同处理", "当前仅同步知情进度")
    .replaceAll("已知情并确认可协同", "已查看本次在线协助进度");
  return {
    ...baseEvent,
    status: emergencyAssistanceStatuses.includes(event.status)
      ? event.status
      : ["未接通", "待回拨"].includes(event.status)
        ? "待接听"
        : ["已取消", "已结束"].includes(event.status)
          ? "已完成"
          : "处理中",
    handler: event.handler || event.endedBy || "赵亚男",
    result: normalizeCopy(["部分通知失败", "通知已全部送达", "等待处理", "误触已结束", "已结束"].includes(event.result) ? (event.endNote || "") : (event.result || "")),
    childrenContacted: Boolean(event.childrenContacted),
    completedAt: event.completedAt || event.endedAt || "",
    completedBy: event.completedBy || event.endedBy || "",
    callCenter: {
      status: "—", lastAttemptAt: "", answeredAt: "", callbackAt: "", agent: "—",
      ...initialCallCenter,
      ...(event.callCenter || {}),
      result: normalizeCopy(event.callCenter?.result || initialCallCenter.result || ""),
      note: normalizeCopy(event.callCenter?.note || initialCallCenter.note || ""),
    },
    childResult: {
      status: persistedChildResult.status || initialChildResult.status || "未同步",
      resultSummary: normalizeCopy(persistedChildResult.resultSummary || persistedChildResult.result || initialChildResult.resultSummary || initialChildResult.result || ""),
      callCenterNote: normalizeCopy(persistedChildResult.callCenterNote || persistedChildResult.note || initialChildResult.callCenterNote || initialChildResult.note || event.callCenter?.note || initialCallCenter.note || ""),
      publishedAt: persistedChildResult.publishedAt || initialChildResult.publishedAt || "",
    },
    sourceDevice: normalizeCopy(event.sourceDevice),
    notifications: (event.notifications || []).map((item) => ({ ...item, recipientType: "子女", contactStatus: item.contactStatus || (item.viewedAt ? "已联系" : "未联系"), contactedAt: item.contactedAt || "" })),
    timeline: timelineSource.map((item) => ({
      ...item,
      title: normalizeCopy(item.title),
      detail: normalizeCopy(item.detail),
    })),
  };
}

const communityContentTypeLabels = {
  announcement: "社区公告",
  life_info: "生活资讯",
  topic: "社区话题",
  alert: "警惕事项",
};
const communityContentStatusLabels = { unpublished: "已停用", published: "已发布", disabled: "已停用" };
const communityParticipationStatusLabels = { interested: "想参加" };
const communityLiveStatusLabels = { not_started: "未开始", live: "直播中", ended: "已结束" };
const getCommunityActivityStatus = (activity) => {
  if (activity.isOffline) return "已下架";
  const startAt = new Date(activity.startAt).getTime();
  const endAt = new Date(activity.endAt).getTime();
  const now = Date.now();
  if (Number.isFinite(endAt) && now >= endAt) return "已结束";
  if (Number.isFinite(startAt) && now >= startAt) return "进行中";
  return "未开始";
};
const getCommunityActivityRegistrationPhase = (activity) => {
  if (activity.isOffline) return "报名结束";
  const registrationStartAt = new Date(activity.registrationStartAt).getTime();
  const registrationEndAt = new Date(activity.registrationEndAt).getTime();
  const now = Date.now();
  if (Number.isFinite(registrationEndAt) && now >= registrationEndAt) return "报名结束";
  if (Number.isFinite(registrationStartAt) && now >= registrationStartAt) return "报名中";
  return "未开始报名";
};
const isValidHttpUrl = (value = "") => {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};
const validateActivityLiveConfig = (activity) => {
  if (!activity.liveEnabled) return {};
  const errors = {};
  if (!activity.scheduledLiveStartAt) errors.scheduledLiveStartAt = "请选择预计开播时间";
  const meetingId = String(activity.zoomMeetingId || "").trim();
  const meetingIdDigits = meetingId.replace(/\D/g, "");
  if (!meetingId) errors.zoomMeetingId = "请输入 Zoom 会议 ID";
  else if (!/^[\d\s-]+$/.test(meetingId) || meetingIdDigits.length < 9 || meetingIdDigits.length > 11) errors.zoomMeetingId = "请输入 9–11 位数字的 Zoom 会议 ID";
  if (String(activity.zoomJoinUrl || "").trim() && !isValidHttpUrl(activity.zoomJoinUrl)) errors.zoomJoinUrl = "请输入合法的 http/https Zoom 加入链接";
  return errors;
};
const getActivityLivePresentation = (activity) => {
  if (!activity.liveEnabled) return activity.scheduledLiveStartAt || activity.zoomMeetingId || activity.zoomJoinUrl
    ? { label: "未提供", tone: "muted", detail: "Zoom 会议信息已保留" }
    : { label: "不提供直播", tone: "muted", detail: "仅支持线下参加" };
  if (activity.liveMockState === "load_failed") return { label: "加载失败", tone: "danger", detail: "可重试，不改变参加意向" };
  if (activity.liveMockState === "interrupted") return { label: "直播中断", tone: "danger", detail: "可恢复，不改变活动状态" };
  return { label: communityLiveStatusLabels[activity.liveStatus] || "未开始", tone: activity.liveStatus === "live" ? "success" : "default", detail: activity.scheduledLiveStartAt ? `预计 ${activity.scheduledLiveStartAt.replace("T", " ")}` : "—" };
};
const communityCoverAssets = {
  alert: activitySafetyCover,
  announcement: activityTaichiCover,
  life_info: activityHealthCover,
  topic: activityMusicCover,
  "ACT-001": activityTaichiCover,
  "ACT-002": activitySafetyCover,
  "ACT-005": activityMusicCover,
  "ACT-006": activityHealthCover,
  "ACT-007": activityHealthCover,
  "ACT-008": activitySafetyCover,
};

const defaultActivityScopes = [
  { id: "ACT-SCOPE-HEALTH", name: "健康活动", defaultCover: activityHealthCover },
  { id: "ACT-SCOPE-SAFETY", name: "安全讲座", defaultCover: activitySafetyCover },
  { id: "ACT-SCOPE-INTEREST", name: "兴趣活动", defaultCover: activityMusicCover },
  { id: "ACT-SCOPE-COMMUNITY", name: "社区交流", defaultCover: activityTaichiCover },
];
const activityScopeStorageKey = "u2g-community-activity-scopes-v26";
const activityScopeDefaultCovers = [activityHealthCover, activitySafetyCover, activityMusicCover, activityTaichiCover];
const getActivityScopeName = (activity = {}) => activity.activityScopeName || activity.category || "";
const getActivityScopeId = (activity = {}) => {
  if (activity.activityScopeId) return activity.activityScopeId;
  const matchedDefault = defaultActivityScopes.find((scope) => scope.name === getActivityScopeName(activity));
  return matchedDefault?.id || `ACT-SCOPE-LEGACY-${activity.id || "UNKNOWN"}`;
};
const getActivityScopeDefaultCover = (activity = {}) => {
  const scopeId = getActivityScopeId(activity);
  const defaultScope = defaultActivityScopes.find((scope) => scope.id === scopeId || scope.name === getActivityScopeName(activity));
  if (defaultScope) return defaultScope.defaultCover;
  const hash = Array.from(scopeId).reduce((total, character) => total + character.charCodeAt(0), 0);
  return activityScopeDefaultCovers[hash % activityScopeDefaultCovers.length];
};
const normalizeCommunityActivityScope = (activity) => {
  const activityScopeName = getActivityScopeName(activity);
  return { ...activity, activityScopeId: getActivityScopeId(activity), activityScopeName, category: activityScopeName };
};
const formatMockDateTime = (value = "") => value ? value.slice(0, 16).replace("T", " ") : "";
const formatMockInputDateTime = (value = "") => value ? value.slice(0, 16) : "";

const initialSafetyNews = communityLifeMock.communityContents.map((item) => ({
  id: item.id,
  projectId: item.projectId,
  communityId: item.communityId,
  resourceType: item.resourceType,
  type: communityContentTypeLabels[item.resourceType],
  title: item.title,
  description: item.summary,
  content: richTextToPlainText(item.bodyHtml),
  contentHtml: item.bodyHtml,
  cover: communityCoverAssets[item.resourceType] || "",
  coverUrl: item.coverUrl,
  source: item.source,
  audience: item.audience,
  publishAt: formatMockDateTime(item.publishAt),
  validUntil: formatMockDateTime(item.validUntil),
  displayOrder: item.displayOrder,
  status: communityContentStatusLabels[item.publishStatus],
  updatedAt: formatMockDateTime(item.updatedAt),
}));

const sharedAnnouncementToSafetyNews = (item) => ({
  id: item.id,
  projectId: item.projectId,
  communityId: item.communityId,
  resourceType: "announcement",
  type: "社区公告",
  title: item.title,
  description: item.summary,
  content: richTextToPlainText(item.bodyHtml),
  contentHtml: item.bodyHtml,
  cover: item.coverUrl || "",
  coverUrl: item.coverUrl || "",
  coverKind: item.coverKind || (item.coverUrl ? "image" : "default_icon"),
  source: item.source,
  audience: item.audience || "当前社区全部老人",
  publishAt: formatMockDateTime(item.publishAt),
  validUntil: formatMockDateTime(item.validUntil),
  displayOrder: item.displayOrder,
  status: item.publishStatus === "disabled" ? "已停用" : "已发布",
  syncToRecommendation: item.syncToRecommendation !== false,
  recommendationStartsAt: item.recommendationStartsAt || "",
  recommendationEndsAt: item.recommendationEndsAt || "",
  updatedAt: formatMockDateTime(item.updatedAt),
});

const safetyNewsToSharedAnnouncement = (record) => ({
  id: record.id,
  projectId: record.projectId,
  communityId: record.communityId || record.projectId,
  resourceType: "announcement",
  title: record.title,
  summary: record.description,
  bodyHtml: record.contentHtml || legacyContentToHtml(record.content),
  coverUrl: record.coverUrl || "",
  source: record.source,
  audience: "当前社区全部老人",
  publishAt: record.publishAt,
  validUntil: record.validUntil,
  displayOrder: record.displayOrder,
  publishStatus: getCommunityContentStatus(record) === "已停用" ? "disabled" : "published",
  syncToRecommendation: record.syncToRecommendation !== false,
  recommendationStartsAt: record.recommendationStartsAt || "",
  recommendationEndsAt: record.recommendationEndsAt || "",
  updatedAt: record.updatedAt,
});

const mergeSharedAnnouncements = (records, sharedRecords = readSharedCommunityAnnouncements()) => [
  ...records.filter((record) => record.type !== "社区公告"),
  ...sharedRecords.map(sharedAnnouncementToSafetyNews),
];

const communityTopicAdminNames = {
  "ADMIN-001": "赵亚男",
  "ADMIN-002": "王淑芬",
  "ADMIN-CURRENT": "赵亚男",
};

const normalizeCommunityTopic = (item) => ({
  ...item,
  createdAt: formatMockDateTime(item.createdAt),
  publishedAt: formatMockDateTime(item.publishedAt || item.createdAt),
  initiatorName: item.initiatorType === "admin" ? (communityTopicAdminNames[item.initiatorId] || item.initiatorName) : item.initiatorName,
  body: richTextToPlainText(item.bodyHtml),
});

const normalizeTopicComment = (item) => ({
  ...item,
  authorName: item.authorType === "admin" ? (communityTopicAdminNames[item.authorId] || item.authorName) : item.authorName,
  createdAt: formatMockDateTime(item.createdAt),
});

const initialCommunityTopics = (communityLifeMock.communityTopics || []).map(normalizeCommunityTopic);

const initialTopicComments = (communityLifeMock.topicComments || []).map(normalizeTopicComment);

const initialCommunityActivities = communityLifeMock.communityActivities.map((item) => ({
  id: item.id,
  projectId: item.projectId,
  communityId: item.communityId,
  resourceType: item.resourceType,
  title: item.title,
  activityScopeId: getActivityScopeId(item),
  activityScopeName: getActivityScopeName(item),
  category: getActivityScopeName(item),
  description: item.summary,
  contentHtml: item.bodyHtml,
  cover: communityCoverAssets[item.id] || "",
  coverUrl: item.coverUrl,
  startAt: formatMockInputDateTime(item.startAt),
  endAt: formatMockInputDateTime(item.endAt),
  location: item.location,
  capacity: item.capacity,
  registrationStartAt: formatMockInputDateTime(item.registrationStartAt),
  registrationEndAt: formatMockInputDateTime(item.registrationEndAt),
  isOffline: Boolean(item.isOffline),
  contact: item.contact,
  liveEnabled: Boolean(item.liveEnabled),
  liveStatus: item.liveStatus || "not_started",
  scheduledLiveStartAt: formatMockInputDateTime(item.scheduledLiveStartAt),
  zoomMeetingId: item.zoomMeetingId || "",
  zoomMeetingPassword: item.zoomMeetingPassword || "",
  zoomJoinUrl: item.zoomJoinUrl || "",
  liveMockState: item.liveMockState || "normal",
  publishedAt: formatMockDateTime(item.publishAt),
  updatedAt: formatMockDateTime(item.updatedAt),
})).map(normalizeCommunityActivityScope);

const initialActivityRegistrations = Array.from(new Map(communityLifeMock.activityParticipationIntents.filter((item) => item.participationStatus === "interested").map((item) => ({
  id: item.id,
  projectId: item.projectId,
  communityId: item.communityId,
  activityId: item.activityId,
  elderlyId: item.elderlyId,
  registeredAt: formatMockDateTime(item.submittedAt),
  status: communityParticipationStatusLabels[item.participationStatus],
})).map((registration) => [`${registration.activityId}:${registration.elderlyId}`, registration])).values());

const initialFamilyAlbumBatches = [
  { id: "BATCH-20260727-01", uploaderId: "RU-00031", elderlyId: "SG-E-000128", categoryNameSnapshot: "家庭日常", contentType: "照片和视频", photoCount: 4, videoCount: 2, hasMessage: true, uploadedAt: "2026-07-27 09:18", publishStatus: "已发布", syncStatus: "已同步", successCount: 6, failedCount: 0, lastSyncAt: "2026-07-27 09:19", syncError: "", firstViewedAt: "2026-07-27 09:42", likedMediaCount: 3, lastLikedAt: "2026-07-27 09:46", relationStatus: "有效" },
  { id: "BATCH-20260726-03", uploaderId: "RU-00030", elderlyId: "SG-E-000127", categoryNameSnapshot: "节日团聚", contentType: "仅视频", photoCount: 0, videoCount: 3, hasMessage: true, uploadedAt: "2026-07-26 20:36", publishStatus: "已发布", syncStatus: "同步失败", successCount: 0, failedCount: 3, lastSyncAt: "2026-07-26 20:38", syncError: "3 段视频同步失败，等待老人端网络恢复后重试", firstViewedAt: "", likedMediaCount: 0, lastLikedAt: "", relationStatus: "有效" },
  { id: "BATCH-20260726-05", uploaderId: "RU-00029", elderlyId: "SG-E-000126", categoryNameSnapshot: "旅行时光", contentType: "照片和视频", photoCount: 3, videoCount: 2, hasMessage: true, uploadedAt: "2026-07-26 16:10", publishStatus: "已发布", syncStatus: "部分失败", successCount: 4, failedCount: 1, lastSyncAt: "2026-07-26 16:12", syncError: "4 个影像同步成功，1 段视频同步失败", firstViewedAt: "2026-07-26 18:20", likedMediaCount: 1, lastLikedAt: "2026-07-26 18:24", relationStatus: "有效" },
  { id: "BATCH-20260725-02", uploaderId: "RU-00028", elderlyId: "SG-E-000124", categoryNameSnapshot: "成长记录", contentType: "仅照片", photoCount: 2, videoCount: 0, hasMessage: true, uploadedAt: "2026-07-25 18:22", publishStatus: "已发布", syncStatus: "同步中", successCount: 1, failedCount: 0, lastSyncAt: "2026-07-25 18:23", syncError: "", firstViewedAt: "", likedMediaCount: 0, lastLikedAt: "", relationStatus: "有效" },
  { id: "BATCH-20260724-04", uploaderId: "RU-00027", elderlyId: "SG-E-000123", categoryNameSnapshot: "家庭日常", contentType: "照片和视频", photoCount: 4, videoCount: 2, hasMessage: false, uploadedAt: "2026-07-24 11:06", publishStatus: "已撤回", syncStatus: "已撤回", successCount: 6, failedCount: 0, lastSyncAt: "2026-07-26 15:20", syncError: "", firstViewedAt: "2026-07-24 11:30", likedMediaCount: 4, lastLikedAt: "2026-07-24 11:31", relationStatus: "有效", withdrawnBy: "赵亚男", withdrawnAt: "2026-07-26 15:20", withdrawalReason: "子女反馈该批次重复上传" },
  { id: "BATCH-20260723-02", uploaderId: "RU-00029", elderlyId: "SG-E-000124", categoryNameSnapshot: "节日团聚", contentType: "仅照片", photoCount: 4, videoCount: 0, hasMessage: true, uploadedAt: "2026-07-23 21:15", publishStatus: "已发布", syncStatus: "已同步", successCount: 4, failedCount: 0, lastSyncAt: "2026-07-23 21:17", syncError: "", firstViewedAt: "2026-07-24 07:55", likedMediaCount: 0, lastLikedAt: "", relationStatus: "有效" },
  { id: "BATCH-20260722-01", uploaderId: "RU-00031", elderlyId: "SG-E-000128", categoryNameSnapshot: "旅行时光", contentType: "仅照片", photoCount: 3, videoCount: 0, hasMessage: true, uploadedAt: "2026-07-22 10:08", publishStatus: "发布失败", syncStatus: "未入队", successCount: 0, failedCount: 3, lastSyncAt: "—", syncError: "上传批次未完成，没有进入老人端同步队列", firstViewedAt: "", likedMediaCount: 0, lastLikedAt: "", relationStatus: "有效" },
];

const recommendationTypes = [
  { key: "announcement", label: "社区公告" },
  { key: "life_info", label: "生活资讯" },
  { key: "alert", label: "警惕事项" },
  { key: "activity", label: "社区活动" },
  { key: "third_party_entertainment", label: "第三方娱乐" },
];

const recommendationTypeByCommunityContent = {
  "社区公告": "announcement",
  "生活资讯": "life_info",
  "警惕事项": "alert",
};

function normalizeRecommendationSourceDateTime(value, endOfDay = false) {
  if (!value) return endOfDay ? "2099-12-31T23:59" : recommendationMockNow;
  const normalized = String(value).replace(" ", "T");
  if (normalized.includes("T")) return normalized.slice(0, 16);
  return `${normalized.slice(0, 10)}T${endOfDay ? "23:59" : "00:00"}`;
}

function formatLocalDateTimeValue(date) {
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return localTime.toISOString().slice(0, 16);
}

function createAutomaticRecommendationValidity(publishedAt) {
  const startsAt = normalizeRecommendationSourceDateTime(publishedAt);
  const startDate = new Date(startsAt);
  const safeStartDate = Number.isNaN(startDate.getTime()) ? new Date(recommendationMockNow) : startDate;
  return {
    recommendationStartsAt: formatLocalDateTimeValue(safeStartDate),
    recommendationEndsAt: formatLocalDateTimeValue(new Date(safeStartDate.getTime() + 24 * 60 * 60 * 1000)),
  };
}

function findSourceRecommendation(items, sourceId, type) {
  const matches = items.filter((item) => item.sourceId === sourceId && item.type === type);
  return matches.find((item) => item.sourceManaged)
    || matches.find((item) => item.enabled && item.startsAt <= recommendationMockNow && item.endsAt >= recommendationMockNow)
    || matches.find((item) => item.enabled)
    || matches[0];
}

function dedupeSourceRecommendations(items) {
  const keepBySource = new Map();
  items.forEach((item) => {
    if (!item.sourceId || item.type === "third_party_entertainment" || item.type === "activity") return;
    const key = `${item.type}:${item.sourceId}`;
    if (!keepBySource.has(key)) keepBySource.set(key, findSourceRecommendation(items, item.sourceId, item.type)?.id);
  });
  return items
    .filter((item) => !item.sourceId || ["third_party_entertainment", "activity"].includes(item.type) || keepBySource.get(`${item.type}:${item.sourceId}`) === item.id)
    .map((item) => item.sourceId && !["third_party_entertainment", "activity"].includes(item.type) ? { ...item, sourceManaged: true } : item);
}

const recommendationMockNow = "2026-08-21T10:00";

const initialRecommendationStrategies = [
  { id: "REC-001", projectId: "PRJ-001", name: "明早一起练太极", type: "activity", sourceId: "ACT-001", sourceName: "乐龄太极体验课", sourceUpdatedAt: "2026-08-20 10:30", startsAt: "2026-08-19T08:00", endsAt: "2026-08-22T18:00", enabled: true, displayOrder: 1, durationSeconds: 18, afterView: "continue", createdAt: "2026-08-18T17:30" },
  { id: "REC-002", projectId: "PRJ-001", name: "雨天居家防滑提醒", type: "life_info", sourceId: "SAF-002", sourceName: "雨季居家防滑注意事项", sourceUpdatedAt: "2026-08-21 09:00", startsAt: "2026-08-18T08:00", endsAt: "2026-08-31T23:59", enabled: true, displayOrder: 2, durationSeconds: 20, afterView: "exit", createdAt: "2026-08-19T09:20" },
  { id: "REC-003", projectId: "PRJ-001", name: "周三清洁安排提醒", type: "announcement", sourceId: "SAF-005", sourceName: "周三公共区域清洁安排", sourceUpdatedAt: "2026-08-23 16:30", startsAt: "2026-08-24T08:00", endsAt: "2026-08-27T18:00", enabled: true, displayOrder: 2, durationSeconds: 25, afterView: "continue", createdAt: "2026-08-23T16:30" },
  { id: "REC-004", projectId: "PRJ-002", name: "大巴窑防诈骗分享会", type: "activity", sourceId: "ACT-002", sourceName: "大巴窑防诈骗分享会", sourceUpdatedAt: "2026-08-20 15:20", startsAt: "2026-08-22T09:00", endsAt: "2026-08-24T19:00", enabled: true, displayOrder: 3, durationSeconds: 18, afterView: "exit", createdAt: "2026-08-18T11:00" },
  { id: "REC-005", projectId: "PRJ-001", name: "银行客服诈骗核验", type: "alert", sourceId: "SAF-001", sourceName: "警惕冒充银行客服诈骗", sourceUpdatedAt: "2026-08-20 08:00", startsAt: "2026-08-01T08:00", endsAt: "2026-08-18T23:59", enabled: true, displayOrder: 4, durationSeconds: 22, afterView: "continue", createdAt: "2026-08-01T10:15" },
  { id: "REC-006", projectId: "PRJ-001", name: "防骗提醒暂停投放", type: "alert", sourceId: "SAF-001", sourceName: "警惕冒充银行客服诈骗", sourceUpdatedAt: "2026-08-20 08:00", startsAt: "2026-08-10T08:00", endsAt: "2026-08-31T23:59", enabled: false, displayOrder: 5, durationSeconds: 30, afterView: "continue", createdAt: "2026-08-17T16:00" },
  { id: "REC-007", projectId: "PRJ-001", name: "雨季防滑日常提醒", type: "life_info", sourceId: "SAF-002", sourceName: "雨季居家防滑注意事项", sourceUpdatedAt: "2026-08-21 09:00", startsAt: "2026-08-19T08:00", endsAt: "2026-08-31T23:59", enabled: true, displayOrder: 6, durationSeconds: 30, afterView: "continue", createdAt: "2026-08-19T10:00" },
  { id: "REC-008", projectId: "PRJ-001", name: "社区防骗小课堂", type: "alert", sourceId: "SAF-001", sourceName: "警惕冒充银行客服诈骗", sourceUpdatedAt: "2026-08-20 08:00", startsAt: "2026-08-19T08:00", endsAt: "2026-08-31T23:59", enabled: true, displayOrder: 7, durationSeconds: 20, afterView: "continue", createdAt: "2026-08-19T12:00" },
  { id: "REC-009", projectId: "PRJ-001", name: "周末防诈骗提醒", type: "alert", sourceId: "SAF-001", sourceName: "警惕冒充银行客服诈骗", sourceUpdatedAt: "2026-08-20 08:00", startsAt: "2026-08-23T09:00", endsAt: "2026-08-30T18:00", enabled: true, displayOrder: 3, durationSeconds: 20, afterView: "exit", createdAt: "2026-08-20T14:30" },
  { id: "REC-010", projectId: "PRJ-001", name: "Spotify", type: "third_party_entertainment", sourceId: "ENT-002", sourceName: "Spotify", sourceUpdatedAt: "2026-10-23 10:00", thirdPartyUrl: "https://open.spotify.com/", startsAt: "2026-08-20T08:00", endsAt: "2026-08-31T23:59", enabled: true, displayOrder: 3, durationSeconds: 25, afterView: "continue", createdAt: "2026-08-20T16:20" },
];

function getRecommendationAvailability(item, now = item.type === "activity" ? communityActivityRecommendationNow() : recommendationMockNow) {
  if (!item.enabled) return "已停用";
  if (item.sourceUnavailable) return "来源不可用";
  if (item.startsAt > now) return "未生效";
  if (item.endsAt < now) return "已失效";
  return "可展示";
}

function sortRecommendations(items) {
  return [...items].sort((a, b) => Number(a.displayOrder) - Number(b.displayOrder)
    || String(a.createdAt).localeCompare(String(b.createdAt)));
}

function isRecommendationScheduledForDate(item, date) {
  return !item.sourceUnavailable && item.enabled && item.startsAt.slice(0, 10) <= date && item.endsAt.slice(0, 10) >= date
    && (item.type !== "activity" || (!item.activityEndsAt || `${date}T00:00` < item.activityEndsAt) && (!item.activityPublishedAt || `${date}T23:59` >= item.activityPublishedAt));
}

function getRecommendationDayItems(items, date) {
  return sortRecommendations(items.filter((item) => isRecommendationScheduledForDate(item, date)));
}

function formatRecommendationDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function buildRecommendationCalendar(year, month) {
  const days = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  return [...Array(offset).fill(null), ...Array.from({ length: days }, (_, index) => formatRecommendationDate(year, month, index + 1))];
}

function buildRecommendationWeek(date) {
  const anchor = new Date(`${date}T12:00:00`);
  const offset = (anchor.getDay() + 6) % 7;
  anchor.setDate(anchor.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(anchor);
    day.setDate(anchor.getDate() + index);
    return formatRecommendationDate(day.getFullYear(), day.getMonth(), day.getDate());
  });
}

function formatRecommendationWeekRange(days) {
  const first = days[0];
  const last = days[days.length - 1];
  const firstYear = Number(first.slice(0, 4));
  const lastYear = Number(last.slice(0, 4));
  const firstLabel = `${firstYear} 年 ${Number(first.slice(5, 7))} 月 ${Number(first.slice(8, 10))} 日`;
  const lastLabel = firstYear === lastYear
    ? `${Number(last.slice(5, 7))} 月 ${Number(last.slice(8, 10))} 日`
    : `${lastYear} 年 ${Number(last.slice(5, 7))} 月 ${Number(last.slice(8, 10))} 日`;
  return `${firstLabel} – ${lastLabel}`;
}

const genericRows = {
  safety: [
    ["警惕冒充银行客服诈骗", "诈骗提醒", "全部老人", "已发布", "92%", "2026-07-15 16:20"],
    ["雨季居家防滑注意事项", "家居安全", "红山社区", "已发布", "78%", "2026-07-14 09:10"],
    ["社区维修工程通知", "社区公告", "大巴窑关怀中心", "草稿", "—", "2026-07-16 11:05"],
    ["陌生人上门服务核验指南", "生活安全", "全部老人", "已撤回", "88%", "2026-07-08 13:40"],
  ],
  activities: initialCommunityActivities.map((activity) => [activity.title, activity.activityScopeName, activity.startAt.replace("T", " "), activity.location, getCommunityActivityStatus(activity)]),
  devices: [
    ["客厅活动感知器", "SN-A20-88931", "陈美玲 / 客厅", "在线", "2 分钟前", "已校验"],
    ["卧室活动感知器", "SN-A20-88932", "陈美玲 / 卧室", "在线", "6 分钟前", "已校验"],
    ["厨房活动感知器", "SN-A18-77304", "黄国强 / 厨房", "离线", "4 小时前", "需检查"],
    ["玄关活动感知器", "SN-A22-93012", "王德昌 / 玄关", "待安装", "—", "待校验"],
  ],
};

const headersByPage = {
  safety: ["资讯标题", "分类", "发布对象", "状态", "已读率", "更新时间"],
  activities: ["活动名称", "分类", "活动时间", "地点", "意向人数", "状态"],
  devices: ["设备名称", "设备 SN", "绑定位置", "在线状态", "最近上报", "安装状态"],
};

function formatDisplayId(value) {
  return String(value || "").replace(/^SG-/, "").replace(/-SG-/g, "-");
}

function maskPhone(phone) {
  const value = String(phone || "").trim();
  if (!value) return "未提供";
  const parts = value.split(/\s+/);
  const countryCode = parts[0]?.startsWith("+") ? parts[0] : "";
  const digits = value.replace(/\D/g, "");
  return `${countryCode} **** ${digits.slice(-4)}`.trim();
}

function StatusTag({ children, tone: toneOverride }) {
  const text = String(children);
  const tone = toneOverride || (/暂未预约成功|未成功|离线|未完成|未接通|未签到|需关注|待回访|停用|已取消|失败|已失效|已作废|已过期|已解除|不可查询|未入队/.test(text)
    ? "danger"
    : /正常|在线|服务中|已发布|已完成|服务完成|已评价|已处理|已确认|已接通|已记录|已校验|已激活|已使用|已最新|已报名|已签到|报名中|启用|有效|同步成功|查询成功|成功|已送达|已查看|通知已全部送达/.test(text)
      ? "success"
      : /待|已发起|草稿|暂停|检查|缓存|尚未查询|同步中|进行中|处理中|等待处理/.test(text)
        ? "warning"
        : "neutral");
  return <span className={`status-tag ${tone}`}>{children}</span>;
}

function ExpandableTagList({ items, limit = 3, className = "" }) {
  const [expanded, setExpanded] = useState(false);
  const visibleItems = expanded ? items : items.slice(0, limit);
  const remainingCount = Math.max(0, items.length - limit);
  return <div className={`multi-value-tag-list ${className}`.trim()}>
    {visibleItems.map((item) => <span key={item.code}><b>{item.text}</b><code>{item.code}</code></span>)}
    {remainingCount > 0 && <button type="button" className="multi-value-tag-toggle" aria-expanded={expanded} onClick={() => setExpanded((current) => !current)}>{expanded ? "收起" : `+${remainingCount} 展开`}</button>}
  </div>;
}

function TabletOnlineStatusTag({ children }) {
  return <span className={`status-tag ${children === "在线" ? "success" : "neutral"}`}>{children}</span>;
}

const overviewAttentionMock = [
  { id: "clue-001", elderlyId: "SG-E-000128", projectId: "PRJ-001", sourceRecordId: "EM-001", type: "在线协助", elderly: "陈美玲", description: "在线协助正在处理中", source: "在线协助", generatedAt: "2026-07-28 09:42", status: "处理中", handler: "赵亚男", callStatus: "呼叫已接通，社区人员已介入", notificationStatus: "子女 2 人已送达，1 人通知失败", page: "emergencyHelp" },
  { id: "clue-002", elderlyId: "SG-E-000125", projectId: "PRJ-001", sourceRecordId: "EM-002", type: "在线协助", elderly: "王德昌", description: "在线协助已接通，等待运营确认", source: "在线协助", generatedAt: "2026-07-28 09:26", status: "待确认", handler: "赵亚男", callStatus: "呼叫中心已接听，老人情况稳定", notificationStatus: "子女 1 人已送达", page: "emergencyHelp" },
  { id: "clue-003", elderlyId: "SG-E-000128", projectId: "PRJ-001", sourceRecordId: "SEN-002", type: "房间传感器离线", elderly: "陈美玲", description: "卧室活动传感器离线", source: "房间活动传感器", generatedAt: "2026-07-28 09:18", status: "待处理", deviceName: "卧室活动传感器", deviceCode: "SN-A20-88932", validationStatus: "已离线 24 分钟", page: "sensorDevices" },
  { id: "clue-004", elderlyId: "SG-E-000125", projectId: "PRJ-001", sourceRecordId: "SEN-009", type: "房间传感器离线", elderly: "王德昌", description: "玄关活动传感器离线", source: "房间活动传感器", generatedAt: "2026-07-28 08:52", status: "待处理", deviceName: "玄关活动传感器", deviceCode: "SN-A22-93012", validationStatus: "已离线 50 分钟", page: "sensorDevices" },
];

const inactivityTodoTemplates = [
  { name: "陈美玲", hours: 3, room: "客厅", lastAt: "2026-07-28 06:38", generatedAt: "2026-07-28 09:38" },
  { name: "王德昌", hours: 4, room: "卧室", lastAt: "2026-07-28 05:12", generatedAt: "2026-07-28 09:12" },
];

function buildInactivityTodoItems(records, sensors = []) {
  const uniqueRecords = [...new Map(records.map((record) => [record.name, record])).values()];
  return inactivityTodoTemplates.map((template, index) => {
    const record = uniqueRecords[index];
    const normalizedSensors = sensors.map((sensor) => ({ ...sensor, projectId: record?.projectId, installed: sensor.installStatus === "已安装", bound: Boolean(sensor.elderlyId), disabled: sensor.installStatus === "已停用" }));
    if (!record || !canFormInactivityConclusion({ sensors: normalizedSensors.filter((sensor) => sensor.elderlyId === record.id), projectId: record.projectId })) return null;
    const elderly = record?.name || template.name;
    return {
      id: `inactivity-${record?.id || index + 1}`,
      elderlyId: record.id,
      projectId: record.projectId,
      sourceRecordId: `inactivity-${record.id}`,
      type: "无活动",
      elderly,
      description: `连续 ${template.hours} 小时无活动`,
      clue: `最后活动：${template.room} · ${template.lastAt}`,
      inactiveHours: template.hours,
      lastActivityRoom: template.room,
      lastActivityAt: template.lastAt,
      matchedRule: `连续 ${template.hours} 小时无活动`,
      source: "无活动提醒",
      generatedAt: template.generatedAt,
      status: "待处理",
      page: "elderlyDataDashboard",
    };
  }).filter(Boolean);
}

const overviewTrendMock = {
  reminder: { label: "提醒完成率", unit: "%", values: [82, 86, null, 75, 88, 91, 67] },
  device: { label: "设备在线率", unit: "%", values: [80, 80, 100, 100, 80, 80, 80] },
  safety: { label: "社区内容阅读率", unit: "%", values: [65, 71, 74, null, 78, 82, 84] },
  service: { label: "已完成预约服务", unit: "单", values: [2, 3, null, 4, 1, 5, 3] },
};

const platformIssueMeta = Object.freeze({
  "平板离线": { severity: "中", severityRank: 2, reason: "已绑定平板连续离线超过 30 分钟", destination: "devices", actionLabel: "前往平板设备", columns: [["projectName", "项目 / 社区"], ["deviceId", "设备编号"], ["lastOnline", "最后在线时间"], ["offlineDuration", "离线时长"]] },
  "升级失败": { severity: "高", severityRank: 3, reason: "设备最近一次升级执行失败，需要重新处理", destination: "ota", actionLabel: "前往 OTA 任务", columns: [["deviceId", "设备编号"], ["targetVersion", "目标版本"], ["taskId", "任务编号"], ["occurredAt", "失败时间"], ["failureReason", "失败原因"]] },
  "升级停滞": { severity: "高", severityRank: 3, reason: "设备升级中连续 30 分钟没有进度或心跳上报", destination: "ota", actionLabel: "前往 OTA 任务", columns: [["deviceId", "设备编号"], ["progress", "当前进度"], ["lastReportAt", "最后上报时间"], ["taskId", "任务编号"]] },
  "设备待绑定超时": { severity: "中", severityRank: 2, reason: "平板首次上报超过 24 小时后仍未完成绑定", destination: "devices", actionLabel: "前往平板设备", columns: [["deviceId", "设备编号"], ["recordedAt", "首次上报时间"], ["projectName", "项目 / 社区"], ["elapsed", "等待时长"]] },
  "项目信息缺失": { severity: "低", severityRank: 1, reason: "项目联系人姓名或联系电话尚未填写完整", destination: "editProject", actionLabel: "编辑项目", columns: [["projectName", "项目 / 社区"], ["missingFields", "缺失字段"]] },
  "老人档案未配置": { severity: "低", severityRank: 1, reason: "项目创建超过 24 小时后仍未配置服务老人", destination: "project", actionLabel: "查看项目", columns: [["projectName", "项目 / 社区"], ["createdAt", "项目创建时间"], ["elapsed", "已创建时长"], ["elderlyCount", "服务老人"]] },
});

function parsePlatformDate(value) {
  if (!value || value === "立即生效") return Number.NaN;
  const normalized = String(value).trim().replace(" ", "T");
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  return new Date(hasTimezone ? normalized : `${normalized}+08:00`).getTime();
}

function platformElapsedMinutes(value) {
  const timestamp = parsePlatformDate(value);
  return Number.isFinite(timestamp) ? Math.max(0, Math.floor((Date.now() - timestamp) / 60000)) : Number.NaN;
}

function platformDurationLabel(minutes) {
  if (minutes >= 1440) return `${Math.floor(minutes / 1440)} 天 ${Math.floor((minutes % 1440) / 60)} 小时`;
  if (minutes >= 60) return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分`;
  return `${minutes} 分钟`;
}

function PlatformProjectDetailDrawer({ row, onClose }) {
  return <AdminDrawer title="项目详情" className="platform-project-detail-drawer" onClose={onClose} footer={<button className="secondary-button" onClick={onClose}>关闭</button>}>
    <section className="detail-section"><h3>基本信息</h3><div className="info-grid"><div><span>项目名称</span><b>{row.name}</b></div><div><span>项目状态</span><b><StatusTag>{row.status}</StatusTag></b></div><div><span>国家 / 地区</span><b>{row.country || "待补充"}</b></div><div><span>时区</span><b>{row.timezone || "待补充"}</b></div><div className="full"><span>项目位置</span><b>{row.address || "地址待补充"}</b></div></div></section>
    <section className="detail-section"><h3>联系信息</h3><div className="info-grid"><div><span>项目联系人</span><b>{row.contact || "待补充"}</b></div><div><span>联系电话</span><b>{row.phone || "待补充"}</b></div></div></section>
    <section className="detail-section"><h3>服务与终端概况</h3><div className="info-grid"><div><span>老人档案</span><b>{row.elderlyCount} 位</b></div><div><span>已关联子女账号</span><b>{row.childAccountCount} 人</b></div><div><span>家庭绑定覆盖</span><b>{row.familyCoverageRate}%</b></div><div><span>有效设备在线</span><b>{row.deviceCount ? `${row.onlineDeviceCount} / ${row.deviceCount} 台` : "暂无有效设备"}</b></div></div></section>
    <section className="detail-section"><h3>运行概况</h3><div className="info-grid"><div><span>待处理问题类型</span><b>{row.pendingCount ? `${row.pendingCount} 类` : "正常"}</b></div></div></section>
  </AdminDrawer>;
}

function PlatformIssueDetailDrawer({ issue, onClose, onHandle }) {
  return <AdminDrawer title={`${issue.type}明细`} className="platform-issue-detail-drawer" onClose={onClose} footer={<><button className="secondary-button" onClick={onClose}>关闭</button><button className="primary-button" onClick={() => onHandle(issue)}>{issue.actionLabel}</button></>}>
    <section className="detail-section"><h3>影响范围</h3><div className="info-grid"><div><span>问题类型</span><b>{issue.type}</b></div><div><span>优先级</span><b>{issue.severity}</b></div><div><span>影响项目</span><b>{issue.projectCount} 个</b></div>{issue.deviceCount > 0 && <div><span>影响设备</span><b>{issue.deviceCount} 台</b></div>}<div className="full"><span>触发原因</span><b>{issue.reason}</b></div><div className="full"><span>项目范围</span><b>{issue.projectNames.join("、")}</b></div></div></section>
    <section className="detail-section"><div className="detail-section-title"><h3>问题明细</h3><b>{issue.details.length} 条</b></div><div className="table-scroll"><table className="platform-issue-detail-table"><thead><tr>{issue.columns.map(([, label]) => <th key={label}>{label}</th>)}</tr></thead><tbody>{issue.details.map((detail) => <tr key={detail.id}>{issue.columns.map(([field, label]) => <td key={label}>{field === "deviceId" ? formatDisplayId(detail[field]) : detail[field] ?? "—"}</td>)}</tr>)}</tbody></table></div></section>
  </AdminDrawer>;
}

function PlatformOverview({ projects, elderlyRecords, tablets, sensors, familyRelations, serviceRecords, members, scenario = "normal", onSaveProject, onOpenPlatformDevices, onOpenPlatformOta, onOpenProject }) {
  const [detailProjectId, setDetailProjectId] = useState("");
  const [detailIssueType, setDetailIssueType] = useState("");
  const [editingProjectId, setEditingProjectId] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);
  const childRelationNames = new Set(["儿子", "女儿"]);
  const uniqueById = (records) => [...new Map(records.filter((record) => record?.id).map((record) => [record.id, record])).values()];
  const uniqueElderlyRecords = uniqueById(elderlyRecords);
  const uniqueFamilyRelations = uniqueById(familyRelations);
  const uniqueTablets = uniqueById(tablets);
  const uniqueSensors = uniqueById(sensors);
  const uniqueServiceRecords = uniqueById(serviceRecords);
  const elderlyIds = new Set(uniqueElderlyRecords.map((record) => record.id));
  const linkedChildAccounts = uniqueById(relativeAccounts.filter((account) => account.links.some((link) => elderlyIds.has(link.elderlyId) && childRelationNames.has(link.relation))));
  const activeFamilyRelations = uniqueFamilyRelations.filter((relation) => relation.status === "正常" && elderlyIds.has(relation.elderlyId));
  const boundElderlyIds = new Set(activeFamilyRelations.map((relation) => relation.elderlyId));
  const activeTablets = uniqueTablets.filter((device) => device.boundElderlyId && elderlyIds.has(device.boundElderlyId));
  const activeSensors = uniqueSensors.filter((device) => device.elderlyId && elderlyIds.has(device.elderlyId) && device.installStatus === "已安装" && device.onlineStatus !== "停用");
  const validDevices = [...activeTablets, ...activeSensors];
  const onlineDeviceCount = validDevices.filter((device) => device.onlineStatus === "在线").length;
  const serviceStatuses = ["待处理", "处理中", "已处理", "已失效"];
  const serviceTypeStatusGroups = ["联系动态", "请家人帮忙"].map((type) => ({ label: type, items: serviceStatuses.map((status, index) => ({ label: status, value: uniqueServiceRecords.filter((record) => getServiceAssistanceRecordType(record) === type && getServiceAssistanceStatus(record) === status).length, tone: ["amber", "blue", "indigo", "slate"][index] })) }));
  const baseRows = projects.map((project) => {
    const projectElderly = uniqueElderlyRecords.filter((record) => record.projectId === project.id);
    const projectElderlyIds = new Set(projectElderly.map((record) => record.id));
    const projectChildAccounts = linkedChildAccounts.filter((account) => account.links.some((link) => projectElderlyIds.has(link.elderlyId) && childRelationNames.has(link.relation)));
    const projectBoundElderlyCount = new Set(activeFamilyRelations.filter((relation) => projectElderlyIds.has(relation.elderlyId)).map((relation) => relation.elderlyId)).size;
    const projectTablets = activeTablets.filter((device) => device.projectId ? device.projectId === project.id : projectElderlyIds.has(device.boundElderlyId));
    const projectSensors = activeSensors.filter((device) => device.projectId ? device.projectId === project.id : projectElderlyIds.has(device.elderlyId));
    const projectDevices = [...projectTablets, ...projectSensors];
    const projectOnlineDevices = projectDevices.filter((device) => device.onlineStatus === "在线").length;
    return {
      ...project,
      elderlyCount: projectElderly.length,
      childAccountCount: projectChildAccounts.length,
      familyCoverageRate: projectElderly.length ? Math.round((projectBoundElderlyCount / projectElderly.length) * 100) : 0,
      deviceCount: projectDevices.length,
      onlineDeviceCount: projectOnlineDevices,
      deviceOnlineRate: projectDevices.length ? Math.round((projectOnlineDevices / projectDevices.length) * 100) : null,
    };
  });
  const storedOtaPackages = (() => {
    try {
      const otaPackages = JSON.parse(window.localStorage.getItem(tabletOtaStorageKey) || "[]");
      return Array.isArray(otaPackages) ? otaPackages : [];
    } catch {
      return [];
    }
  })();
  const storedOtaExecutions = storedOtaPackages.flatMap((otaPackage) => (otaPackage.tasks || []).flatMap((task) => (task.results || []).map((result) => ({
    ...result,
    packageId: otaPackage.id,
    taskId: task.id,
    targetVersion: otaPackage.targetVersion,
    strategy: otaPackage.strategy,
    packageType: otaPackage.packageType,
    createdAt: task.createdAt,
    lastReportAt: result.lastReportAt || task.updatedAt || task.createdAt,
  }))));
  const latestOtaExecutions = uniqueTablets.map((device) => storedOtaExecutions.filter((item) => item.deviceId === device.id).sort((left, right) => String(right.lastReportAt || right.createdAt || "").localeCompare(String(left.lastReportAt || left.createdAt || "")))[0]).filter(Boolean);
  const sourceIssueDetails = [
    ...uniqueTablets.filter((device) => {
      const offlineMinutes = platformElapsedMinutes(device.lastReportAt || device.heartbeatAt);
      return device.boundElderlyId && device.onlineStatus !== "在线" && Number.isFinite(offlineMinutes) && offlineMinutes >= 30;
    }).map((device) => {
      const project = projects.find((item) => item.id === device.projectId);
      const lastReportAt = device.lastReportAt || device.heartbeatAt;
      const offlineMinutes = platformElapsedMinutes(lastReportAt);
      return { id: `offline-${device.id}`, type: "平板离线", projectId: device.projectId, projectName: project?.name || "未知项目", deviceId: device.id, lastOnline: lastReportAt, offlineDuration: platformDurationLabel(offlineMinutes), offlineMinutes, occurredAt: lastReportAt };
    }),
    ...latestOtaExecutions.filter((execution) => execution.status === "失败").map((execution) => {
      const device = uniqueTablets.find((item) => item.id === execution.deviceId);
      const project = projects.find((item) => item.id === device?.projectId);
      return { id: `ota-failed-${execution.deviceId}`, type: "升级失败", projectId: device?.projectId || "", projectName: project?.name || "未归属项目", deviceId: execution.deviceId, targetVersion: execution.targetVersion || "—", taskId: execution.taskId || "—", occurredAt: execution.lastReportAt || execution.createdAt || "—", failureReason: execution.message || "升级失败，请重新发起" };
    }),
    ...latestOtaExecutions.filter((execution) => /下载中|安装中|执行中/.test(execution.status || "") && platformElapsedMinutes(execution.lastReportAt || execution.createdAt) >= 30).map((execution) => {
      const device = uniqueTablets.find((item) => item.id === execution.deviceId);
      const project = projects.find((item) => item.id === device?.projectId);
      const progress = execution.progress || (execution.status === "安装中" ? "72%" : execution.status === "下载中" ? "35%" : "0%");
      return { id: `ota-stalled-${execution.deviceId}`, type: "升级停滞", projectId: device?.projectId || "", projectName: project?.name || "未归属项目", deviceId: execution.deviceId, progress, lastReportAt: execution.lastReportAt || execution.createdAt || "—", taskId: execution.taskId || "—", occurredAt: execution.lastReportAt || execution.createdAt || "" };
    }),
    ...uniqueTablets.filter((device) => !device.boundElderlyId && Number.isFinite(platformElapsedMinutes(device.recordedAt)) && platformElapsedMinutes(device.recordedAt) >= 1440).map((device) => {
      const project = projects.find((item) => item.id === device.projectId);
      const recordedAt = device.recordedAt;
      return { id: `binding-timeout-${device.id}`, type: "设备待绑定超时", projectId: device.projectId, projectName: project?.name || "未归属项目", deviceId: device.id, recordedAt, elapsed: platformDurationLabel(platformElapsedMinutes(recordedAt)), occurredAt: recordedAt };
    }),
    ...projects.filter((project) => project.status === "启用" && (!project.contact?.trim() || !project.phone?.trim())).map((project) => {
      const missingFields = [["contact", "联系人姓名"], ["phone", "联系电话"]].filter(([field]) => !project[field]?.trim()).map(([, label]) => label);
      return { id: `project-info-${project.id}`, type: "项目信息缺失", projectId: project.id, projectName: project.name, deviceId: "", missingFields: missingFields.join("、"), occurredAt: project.updatedAt || project.createdAt || "" };
    }),
    ...baseRows.filter((project) => project.status === "启用" && project.elderlyCount === 0 && Number.isFinite(platformElapsedMinutes(project.createdAt)) && platformElapsedMinutes(project.createdAt) >= 1440).map((project) => {
      const createdAt = project.createdAt;
      return { id: `no-elderly-${project.id}`, type: "老人档案未配置", projectId: project.id, projectName: project.name, deviceId: "", createdAt, elapsed: platformDurationLabel(platformElapsedMinutes(createdAt)), elderlyCount: "0 位", occurredAt: createdAt };
    }),
  ];
  const acceptanceNow = Date.now();
  const acceptanceTime = (minutesAgo) => new Date(acceptanceNow - minutesAgo * 60000).toISOString();
  const acceptanceIssueDetails = scenario === "complete" ? [
    { id: "acceptance-offline-TAB-SG-20260029", type: "平板离线", projectId: "PRJ-003", projectName: projects.find((project) => project.id === "PRJ-003")?.name || "女皇镇社区", deviceId: "TAB-SG-20260029", lastOnline: acceptanceTime(245), offlineDuration: platformDurationLabel(245), offlineMinutes: 245, occurredAt: acceptanceTime(245) },
    { id: "acceptance-ota-failed-TAB-SG-20260031", type: "升级失败", projectId: "PRJ-001", projectName: projects.find((project) => project.id === "PRJ-001")?.name || "红山社区", deviceId: "TAB-SG-20260031", targetVersion: "v1.6.0", taskId: "ACCEPTANCE-OTA-FAIL-001", occurredAt: acceptanceTime(90), failureReason: "升级包校验失败，可重新发起" },
    { id: "acceptance-ota-stalled-TAB-SG-20260030", type: "升级停滞", projectId: "PRJ-002", projectName: projects.find((project) => project.id === "PRJ-002")?.name || "大巴窑社区", deviceId: "TAB-SG-20260030", progress: "62%", lastReportAt: acceptanceTime(65), taskId: "ACCEPTANCE-OTA-STALLED-001", occurredAt: acceptanceTime(65) },
    { id: "acceptance-binding-timeout-TAB-SG-20260032", type: "设备待绑定超时", projectId: "", projectName: "未归属项目", deviceId: "TAB-SG-20260032", recordedAt: acceptanceTime(2880), elapsed: platformDurationLabel(2880), occurredAt: acceptanceTime(2880) },
    { id: "project-info-PRJ-004", type: "项目信息缺失", projectId: "PRJ-004", projectName: projects.find((project) => project.id === "PRJ-004")?.name || "宏茂桥社区", deviceId: "", missingFields: "联系电话", occurredAt: acceptanceTime(30) },
  ] : [];
  const issueDetails = scenario === "empty"
    ? []
    : scenario === "complete"
      ? acceptanceIssueDetails
      : sourceIssueDetails;
  const issueGroups = Object.values(issueDetails.reduce((groups, detail) => {
    const current = groups[detail.type] || { type: detail.type, details: [], ...platformIssueMeta[detail.type] };
    current.details.push(detail);
    groups[detail.type] = current;
    return groups;
  }, {})).map((group) => {
    const projectNames = [...new Set(group.details.map((detail) => detail.projectName))];
    const deviceIds = [...new Set(group.details.map((detail) => detail.deviceId).filter(Boolean))];
    const offlineHigh = group.type === "平板离线" && (group.details.length >= 3 || group.details.some((detail) => detail.offlineMinutes >= 120));
    const occurredTimes = group.details.map((detail) => parsePlatformDate(detail.occurredAt)).filter(Number.isFinite);
    const latestAt = occurredTimes.length ? Math.max(...occurredTimes) : 0;
    return { ...group, ...(offlineHigh ? { severity: "高", severityRank: 3 } : {}), projectNames, projectCount: projectNames.length, deviceCount: deviceIds.length, impactCount: deviceIds.length || projectNames.length, latestAt };
  }).sort((a, b) => b.severityRank - a.severityRank || b.latestAt - a.latestAt);
  const rows = baseRows.map((row) => ({ ...row, pendingCount: new Set(issueDetails.filter((issue) => issue.projectId === row.id).map((issue) => issue.type)).size }));
  const detailRow = rows.find((row) => row.id === detailProjectId);
  const detailIssue = issueGroups.find((issue) => issue.type === detailIssueType);
  const editingProject = projects.find((project) => project.id === editingProjectId);
  const handleIssue = (issue) => {
    const projectId = issue.details[0]?.projectId || "";
    setDetailIssueType("");
    if (issue.destination === "devices") return onOpenPlatformDevices();
    if (issue.destination === "ota") return onOpenPlatformOta();
    if (issue.destination === "editProject") return setEditingProjectId(projectId);
    if (issue.destination === "project" && projectId) return onOpenProject(projectId);
    setDetailProjectId(projectId);
  };
  const deviceGroups = [
    { label: "已绑定平板", items: [{ label: "在线", value: activeTablets.filter((device) => device.onlineStatus === "在线").length, tone: "green" }, { label: "离线", value: activeTablets.filter((device) => device.onlineStatus !== "在线").length, tone: "amber" }] },
    { label: "房间感知器", items: [{ label: "在线", value: activeSensors.filter((device) => device.onlineStatus === "在线").length, tone: "green" }, { label: "离线", value: activeSensors.filter((device) => device.onlineStatus !== "在线").length, tone: "amber" }] },
  ];
  const familyCoverageRate = uniqueElderlyRecords.length ? Math.round((boundElderlyIds.size / uniqueElderlyRecords.length) * 100) : 0;
  return <>
    <div className="page-heading platform-overview-heading"><div><h1>平台总览</h1><p>汇总各运营项目的账号、家庭绑定、设备与服务运行情况</p></div><button className="primary-button" onClick={() => setCreatingProject(true)}><Plus size={16}/>新建项目</button></div>
    <div className="platform-metric-grid platform-overview-metrics">
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>运营中项目</span><MetricHelp label="运营中项目指标说明" content="统计当前状态为启用的运营项目。"/></div><b>{rows.filter((row) => row.status === "启用").length}<small> 个</small></b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>注册老人</span><MetricHelp label="注册老人指标说明" content="老人账号注册时间尚未获取，暂不以老人档案数量代替注册数量。"/></div><b>—</b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>注册子女</span><MetricHelp label="注册子女指标说明" content="平台账号源尚未提供可区分子女身份的字段；亲属账号不能直接等同于子女账号，因此暂不统计。"/></div><b>—</b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>本月新增老人</span><MetricHelp label="本月新增老人指标说明" content="按老人账号的权威注册时间统计；当前未获取该时间，因此显示为“—”。"/></div><b>—</b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>本月新增子女</span><MetricHelp label="本月新增子女指标说明" content="需基于全部已注册子女账号的身份与注册时间统计；当前未获取子女身份口径，因此显示为“—”。"/></div><b>—</b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>设备在线率</span><MetricHelp label="设备在线率指标说明" content={validDevices.length ? `统计已绑定平板与已安装、未停用的房间感知器；当前 ${onlineDeviceCount} 台在线，共 ${validDevices.length} 台有效设备。` : "统计已绑定平板与已安装、未停用的房间感知器；当前暂无有效设备。"}/></div><b>{validDevices.length ? Math.round((onlineDeviceCount / validDevices.length) * 100) : "—"}<small>{validDevices.length ? "%" : ""}</small></b></div>
    </div>
    <div className="overview-chart-grid platform-overview-chart-grid">
      <section className="panel overview-chart-card overview-registration-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>注册增长</h3><MetricHelp label="注册增长口径" content="老人账号缺少注册时间；子女账号缺少可验证的身份字段。两类数据均未形成可用的注册增长口径。"/></div></div><div className="overview-registration-summary"><span>老人注册 <b>—</b><small>暂无注册时间数据</small></span><span>子女新增 <b>—</b><small>子女身份未获取</small></span></div><div className="overview-chart-empty"><span>—</span><b>暂无可用的注册趋势</b></div></section>
      <section className="panel overview-chart-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>家庭绑定</h3><MetricHelp label="家庭绑定口径" content="按稳定 ID 去重后的平台老人档案与当前有效家庭关系统计，绑定时间不作为账号注册时间"/></div><strong className="overview-chart-kpi">{activeFamilyRelations.length}<small>条有效关系</small></strong></div>{uniqueElderlyRecords.length ? <OverviewDonut ariaLabel="平台老人家庭绑定覆盖" centerValue={`${familyCoverageRate}%`} centerLabel={`${boundElderlyIds.size} / ${uniqueElderlyRecords.length} 位老人`} items={[{ label: "已有家人绑定", value: boundElderlyIds.size, unit: "位", tone: "blue" }, { label: "尚无家人绑定", value: Math.max(0, uniqueElderlyRecords.length - boundElderlyIds.size), unit: "位", tone: "pale" }]}/> : <div className="overview-chart-empty"><span>—</span><b>暂无老人档案</b></div>}</section>
      <section className="panel overview-chart-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>设备运行</h3><MetricHelp label="设备运行口径" content="统计已绑定平板与已安装未停用感知器；各设备类型分别以自身有效设备数为分母"/></div><strong className="overview-chart-kpi">{validDevices.length ? `${Math.round((onlineDeviceCount / validDevices.length) * 100)}%` : "—"}<small>在线率</small></strong></div>{validDevices.length ? <><div className="overview-status-rows overview-device-status">{deviceGroups.map((group) => { const total = group.items.reduce((sum, item) => sum + item.value, 0); return <div key={group.label}><span>{group.label}</span><OverviewStackedBar items={group.items} total={total} ariaLabel={`${group.label}在线离线分布`}/><b>{group.items[0].value} / {total}<small>台</small></b></div>; })}</div><div className="overview-shared-legend"><span><i style={{ background: overviewChartToneColors.green }}/>在线<b>{onlineDeviceCount}</b></span><span><i style={{ background: overviewChartToneColors.amber }}/>离线<b>{validDevices.length - onlineDeviceCount}</b></span></div></> : <div className="overview-chart-empty"><span>—</span><b>暂无有效设备</b></div>}</section>
      <section className="panel overview-chart-card service-chart-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>服务处理</h3><MetricHelp label="服务处理口径" content="复用按稳定 ID 去重后的全部项目服务协助记录，按联系动态与请家人帮忙两类、四种统一状态统计"/></div><strong className="overview-chart-kpi">{uniqueServiceRecords.length}<small>条记录</small></strong></div>{uniqueServiceRecords.length ? <><div className="overview-status-rows overview-service-stacks">{serviceTypeStatusGroups.map((group) => { const total = group.items.reduce((sum, item) => sum + item.value, 0); return <div key={group.label}><span>{group.label}</span><OverviewStackedBar items={group.items} total={total} ariaLabel={`${group.label}四态分布`}/><b>{total}<small>条</small></b></div>; })}</div><div className="overview-shared-legend">{serviceStatuses.map((status, index) => <span key={status}><i style={{ background: overviewChartToneColors[["amber", "blue", "indigo", "slate"][index]] }}/>{status}<b>{uniqueServiceRecords.filter((record) => getServiceAssistanceStatus(record) === status).length}</b></span>)}</div></> : <div className="overview-chart-empty"><span>—</span><b>暂无服务记录</b></div>}</section>
    </div>
    <div className="platform-overview-bottom-grid">
    <section className="panel platform-attention-panel">
      <div className="panel-title"><div><h3>待处理事项</h3><p>按优先级和产生时间排序，聚合展示同类运行问题</p></div><span>{issueGroups.length} 类</span></div>
      <div className="platform-action-scroll">
        <div className="platform-action-list" role="table" aria-label="待处理事项列表">
          <div className="platform-action-header" role="row"><span role="columnheader">优先级</span><span role="columnheader">问题</span><span role="columnheader">影响对象</span><span role="columnheader">社区范围</span><span role="columnheader">操作</span></div>
          {issueGroups.map((issue) => {
            const scopeLabel = issue.projectNames.join("、") || "未归属项目";
            const openIssue = () => setDetailIssueType(issue.type);
            return <div className={`platform-action-row severity-${issue.severityRank}`} role="row" tabIndex={0} key={issue.type} onClick={openIssue} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openIssue(); } }}>
              <span className="platform-issue-priority" role="cell">{issue.severity}优先级</span>
              <span className="platform-issue-copy" role="cell"><b title={issue.type}>{issue.type}</b><small title={issue.reason}>{issue.reason}</small></span>
              <span className="platform-issue-impact" role="cell"><b>{issue.deviceCount || issue.projectCount}</b> {issue.deviceCount ? "台设备" : "个项目"}{issue.deviceCount ? <small>{issue.projectCount} 个项目</small> : null}</span>
              <span className="platform-issue-scope" role="cell" title={scopeLabel}>{scopeLabel}</span>
              <button className="table-action" onClick={(event) => { event.stopPropagation(); openIssue(); }}>查看明细</button>
            </div>;
          })}
          {!issueGroups.length && <div className="platform-action-empty">当前没有待处理事项</div>}
        </div>
      </div>
    </section>
    <section className="panel platform-project-summary-panel"><div className="panel-title"><div><h3>项目运行概况</h3><p>按同一事实源核对老人、家庭、设备与平台待处理事项</p></div><span>{rows.length} 个</span></div><div className="platform-project-summary-list">{rows.map((row) => <div className="platform-project-summary-row" key={row.id}>
      <div className="platform-project-summary-name"><span><Building2 size={17}/></span><div><b>{row.name}</b><small>{row.status}</small></div></div>
      <div><span>老人 / 子女</span><b>{row.elderlyCount} / {row.childAccountCount}<small>人</small></b></div>
      <div><span>绑定覆盖</span><b>{row.familyCoverageRate}<small>%</small></b></div>
      <div><span>设备在线</span><b>{row.deviceOnlineRate === null ? "—" : row.deviceOnlineRate}<small>{row.deviceOnlineRate === null ? "" : "%"}</small></b></div>
      <div><span>平台待处理</span><b>{row.pendingCount}<small>类</small></b></div>
    </div>)}</div></section>
    </div>
    {detailRow && <PlatformProjectDetailDrawer row={detailRow} onClose={() => setDetailProjectId("")}/>}
    {detailIssue && <PlatformIssueDetailDrawer issue={detailIssue} onClose={() => setDetailIssueType("")} onHandle={handleIssue}/>}
    {editingProject && <ProjectDrawer project={editingProject} adminMember={members.find((member) => member.projectId === editingProject.id && member.roleId?.endsWith("-ADMIN"))} allMembers={members} onClose={() => setEditingProjectId("")} onSave={(project, adminMember) => { onSaveProject(project, adminMember); setEditingProjectId(""); }}/>}
    {creatingProject && <ProjectDrawer allMembers={members} onClose={() => setCreatingProject(false)} onSave={(project, adminMember) => { onSaveProject(project, adminMember); setCreatingProject(false); }}/>}
  </>;
}

function OverviewAttentionDrawer({ item, contact, onClose, onResolve, onDemoUpdate, demoMode = false, resolved = false }) {
  const [mode, setMode] = useState("view");
  const [outcome, setOutcome] = useState("已接通");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const commonFields = [
    ["发生时间", item.generatedAt], ["处理人", item.handler], ["处理结果", item.result], ["结束时间", item.resolvedAt], ["结束人", item.resolvedBy], ["结束说明", item.resolutionResult],
  ].filter(([, value]) => value);
  const submit = (resolve = false) => {
    if (!note.trim()) return setError(resolve ? "请填写结束说明" : "请填写跟进记录");
    if (resolve && ["未接通", "忙线", "号码无效"].includes(outcome)) return setError("当前联系结果不能结束跟进");
    onDemoUpdate(item.id, { resolve, outcome, note: note.trim() });
  };
  const footer = mode === "view" ? <><button className="secondary-button" onClick={onClose}>关闭</button>{!resolved && (demoMode ? <><button className="secondary-button" onClick={() => setMode("follow")}>记录跟进</button><button className="primary-button" onClick={() => setMode("resolve")}>结束跟进</button></> : <button className="primary-button" onClick={() => onResolve(item)}>前往原业务处理</button>)}</> : <><button className="secondary-button" onClick={() => { setMode("view"); setError(""); }}>取消</button><button className="primary-button" onClick={() => submit(mode === "resolve")}>保存{mode === "resolve" ? "并结束" : "跟进"}</button></>;
  return <AdminDrawer title="待关注事项详情" ariaLabel={`${item.elderly}${item.description}`} className="overview-attention-drawer" onClose={onClose} footer={footer}>
    <section className="overview-attention-hero"><div><span>{item.type}</span><StatusTag>{item.status}</StatusTag></div><h3>{item.elderly}</h3><p>{item.description}</p></section>
    <section className="detail-section"><h3>联系方式</h3><div className="info-grid"><div><span>老人电话</span><b>{contact?.phone || "未获取"}</b></div><div><span>紧急联系人</span><b>{contact?.emergency || "暂无可用联系方式"}</b></div></div></section>
    {commonFields.length > 0 && <section className="detail-section"><h3>处理概况</h3><div className="info-grid">{commonFields.map(([label, value]) => <div className={label === "处理结果" ? "full" : ""} key={label}><span>{label}</span><b>{value}</b></div>)}</div></section>}
    {item.source === "在线协助" && <section className="detail-section"><h3>在线协助处理</h3><div className="info-grid"><div className="full"><span>呼叫处理</span><b>{item.callStatus}</b></div><div className="full"><span>子女通知</span><b>{item.notificationStatus}</b></div></div></section>}
    {item.source === "无活动提醒" && <section className="detail-section"><h3>无活动判断</h3><div className="info-grid"><div><span>持续时长</span><b>{item.inactiveHours} 小时</b></div><div><span>最后活动位置</span><b>{item.lastActivityRoom}</b></div><div><span>最后活动时间</span><b>{item.lastActivityAt}</b></div><div><span>命中规则</span><b>{item.matchedRule}</b></div></div></section>}
    {item.source === "房间活动传感器" && <section className="detail-section"><h3>房间传感器离线</h3><div className="info-grid"><div><span>设备</span><b>{item.deviceName}</b></div><div><span>设备编号</span><b>{item.deviceCode}</b></div><div className="full"><span>离线状态</span><b>{item.validationStatus}</b></div></div></section>}
    {item.followUps?.length > 0 && <section className="detail-section"><h3>跟进记录</h3><div className="info-grid">{item.followUps.map((record) => <div className="full" key={record.id}><span>{record.createdAt} · {record.operator}</span><b>{record.outcome}：{record.note}</b></div>)}</div></section>}
    {mode !== "view" && <section className="form-section"><h3>{mode === "resolve" ? "结束跟进" : "记录跟进"}</h3><label><span>联系结果 *</span><select className="select-control form-select-native" value={outcome} onChange={(event) => { setOutcome(event.target.value); setError(""); }}><option>已接通</option><option>未接通</option><option>忙线</option><option>号码无效</option><option>未拨打</option></select></label><label><span>{mode === "resolve" ? "结束说明" : "跟进记录"} *</span><textarea rows="3" value={note} onChange={(event) => { setNote(event.target.value); setError(""); }} placeholder="请记录联系与后续安排"/>{error && <small className="field-error">{error}</small>}</label><small className="field-help">人工跟进不会改写设备在线状态或老人活动事实。</small></section>}
  </AdminDrawer>;
}

function getSingaporeNowParts(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit", weekday: "long", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(date).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
  return { dateKey: `${parts.year}-${parts.month}-${parts.day}`, dateLabel: `${parts.year}年${Number(parts.month)}月${Number(parts.day)}日 · ${parts.weekday}`, dateTime: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}` };
}

const overviewChartToneColors = { blue: "#3975e8", green: "#45a982", amber: "#f2a33a", indigo: "#6c73d9", violet: "#8b5cf6", pale: "#d9e4f2", slate: "#b9c4d3" };

function OverviewDonut({ items, centerValue, centerLabel, ariaLabel }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let progress = 0;
  return <div className="overview-donut-wrap" role="img" aria-label={ariaLabel}>
    <div className="overview-donut"><svg viewBox="0 0 120 120" aria-hidden="true"><circle className="overview-donut-track" cx="60" cy="60" r={radius}/>{total > 0 && items.map((item) => { const fraction = item.value / total; const offset = circumference * (1 - progress); progress += fraction; return item.value > 0 && <circle key={item.label} className="overview-donut-segment" cx="60" cy="60" r={radius} stroke={overviewChartToneColors[item.tone] || overviewChartToneColors.blue} strokeDasharray={`${circumference * fraction} ${circumference * (1 - fraction)}`} strokeDashoffset={offset}><title>{`${item.label} ${item.value}${item.unit || ""}，占 ${Math.round(fraction * 100)}%`}</title></circle>; })}</svg><div><b>{centerValue}</b><span>{centerLabel}</span></div></div>
    <div className="overview-donut-legend">{items.map((item) => { const percentage = total ? Math.round((item.value / total) * 100) : 0; return <div key={item.label} title={`${item.label} ${item.value}${item.unit || ""}，占 ${percentage}%`} aria-label={`${item.label} ${item.value}${item.unit || ""}，占 ${percentage}%`}><i style={{ background: overviewChartToneColors[item.tone] || overviewChartToneColors.blue }}/><span>{item.label}</span><b>{item.value}<small>{item.unit}</small></b><em>{percentage}%</em></div>; })}</div>
  </div>;
}

function OverviewStackedBar({ items, total, ariaLabel }) {
  return <div className="overview-stacked-bar" role="img" aria-label={ariaLabel}>{total > 0 ? items.map((item) => item.value > 0 && <i key={item.label} aria-label={`${item.label} ${item.value}，占 ${Math.round((item.value / total) * 100)}%`} title={`${item.label} ${item.value}，占 ${Math.round((item.value / total) * 100)}%`} style={{ width: `${(item.value / total) * 100}%`, background: overviewChartToneColors[item.tone] || overviewChartToneColors.blue }}/>) : <span>暂无记录</span>}</div>;
}

function buildRegistrationTrend(accounts, days, dateKey) {
  const end = new Date(`${dateKey}T00:00:00+08:00`);
  const points = Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setDate(end.getDate() - days + index + 1);
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const key = `${values.year}-${values.month}-${values.day}`;
    return { key, label: `${Number(values.month)}/${Number(values.day)}`, value: 0 };
  });
  const pointMap = new Map(points.map((point) => [point.key, point]));
  accounts.forEach((account) => {
    const key = String(account.registeredAt || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    const registeredAt = new Date(`${key}T00:00:00+08:00`);
    if (Number.isNaN(registeredAt.getTime()) || registeredAt > end) return;
    const point = pointMap.get(key);
    if (point) point.value += 1;
  });
  return points;
}

function OverviewRegistrationTrend({ points, elderlyPoints = [] }) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const [pinnedIndex, setPinnedIndex] = useState(null);
  const width = 520;
  const height = 142;
  const left = 34;
  const right = 12;
  const top = 12;
  const bottom = 26;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const dataMax = Math.max(0, ...points.map((point) => point.value), ...elderlyPoints.map((point) => point.value));
  const roughStep = Math.max(1, dataMax / 4);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalizedStep = roughStep / magnitude;
  const tickStep = dataMax <= 4 ? 1 : (normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10) * magnitude;
  const tickMax = dataMax <= 4 ? 4 : Math.ceil(dataMax / tickStep) * tickStep;
  const ticks = Array.from({ length: Math.round(tickMax / tickStep) + 1 }, (_, index) => index * tickStep);
  const toCoordinates = (series) => series.map((point, index) => ({ ...point, x: left + (series.length === 1 ? 0 : (index / (series.length - 1)) * plotWidth), y: top + plotHeight - (point.value / tickMax) * plotHeight }));
  const coordinates = toCoordinates(points);
  const elderlyCoordinates = toCoordinates(elderlyPoints);
  const toPath = (series) => series.map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`).join(" ");
  const labelIndexes = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);
  const activeIndex = pinnedIndex ?? hoverIndex;
  const activePoint = activeIndex === null ? null : coordinates[activeIndex];
  const activeElderlyPoint = activeIndex === null ? null : elderlyCoordinates[activeIndex];
  const activatePoint = (index) => ({ onMouseEnter: () => setHoverIndex(index), onFocus: () => setHoverIndex(index), onBlur: () => setHoverIndex(null), onClick: () => setPinnedIndex((current) => current === index ? null : index), onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setPinnedIndex((current) => current === index ? null : index); } if (event.key === "Escape") setPinnedIndex(null); } });
  return <div className="overview-registration-trend" onMouseLeave={() => setHoverIndex(null)}><div className="overview-registration-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`已关联子女每日注册共 ${points.reduce((sum, point) => sum + point.value, 0)} 人${elderlyPoints.length ? `，老人每日注册共 ${elderlyPoints.reduce((sum, point) => sum + point.value, 0)} 人` : ""}`}>
    {ticks.map((tick) => { const y = top + plotHeight - (tick / tickMax) * plotHeight; return <g key={tick}><line className="overview-trend-grid" x1={left} x2={width - right} y1={y} y2={y} vectorEffect="non-scaling-stroke"/><text className="overview-trend-y-label" x={left - 9} y={y + 3}>{tick}</text></g>; })}
    <path className="overview-trend-line" d={toPath(coordinates)}/>
    {elderlyCoordinates.length > 0 && <path className="overview-trend-line elderly" d={toPath(elderlyCoordinates)}/>}
    {coordinates.map((point, index) => <g key={`relative-${point.key}`}><circle className="overview-trend-point" cx={point.x} cy={point.y} r="3.5" tabIndex="0" role="button" aria-label={`${point.key}，已关联子女 ${point.value} 人${elderlyPoints[index] ? `，老人 ${elderlyPoints[index].value} 人` : ""}`} {...activatePoint(index)}><title>{`${point.key}：已关联子女 ${point.value} 人`}</title></circle>{labelIndexes.has(index) && <text className="overview-trend-x-label" x={point.x} y={height - 5} textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}>{point.label}</text>}</g>)}
    {elderlyCoordinates.map((point, index) => <circle key={`elderly-${point.key}`} className="overview-trend-point elderly" cx={point.x} cy={point.y} r="3.5" tabIndex="0" role="button" aria-label={`${point.key}，老人 ${point.value} 人，已关联子女 ${points[index]?.value || 0} 人`} {...activatePoint(index)}><title>{`${point.key}：老人 ${point.value} 人`}</title></circle>)}
  </svg>{activePoint && <div className="overview-registration-tooltip" role="status" style={{ left: `${(activePoint.x / width) * 100}%`, top: `${Math.max(4, Math.min(height - 72, Math.min(activePoint.y, activeElderlyPoint?.y ?? activePoint.y) - 48))}px`, transform: activeIndex === 0 ? "none" : activeIndex === points.length - 1 ? "translateX(-100%)" : "translateX(-50%)" }}><b>{activePoint.key}</b>{activeElderlyPoint && <span><i className="elderly"/>老人 <strong>{activeElderlyPoint.value} 人</strong></span>}<span><i className="relative"/>已关联子女 <strong>{activePoint.value} 人</strong></span></div>}</div><div className="overview-registration-legend">{elderlyPoints.length > 0 && <span className="elderly"><i/>老人新增注册</span>}<span className="relative"><i/>已关联子女新增注册</span></div></div>;
}

function buildOverviewDemoData(dateKey, communityName) {
  const base = new Date(`${dateKey}T12:00:00+08:00`);
  const dateAt = (offset, time = "09:00") => {
    const value = new Date(base);
    value.setDate(value.getDate() - offset);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit" }).format(value);
    return `${key} ${time}`;
  };
  const elderlyDailyCounts = [4, 7, 3, 0, 9, 6, 12, 8, 5, 14, 10, 7, 16, 11, 6, 13, 9, 15, 8, 12, 17, 10, 14, 7, 18, 11, 15, 9, 13, 16];
  const relativeDailyCounts = [6, 4, 8, 3, 0, 11, 7, 13, 9, 5, 15, 8, 12, 6, 14, 10, 16, 7, 11, 17, 9, 13, 6, 18, 12, 8, 15, 10, 14, 17];
  const seedNames = ["陈美玲", "王德昌", "林秀英", "李玉珍", "黄国强", "周阿顺", "张秀兰", "吴国安"];
  const demoContactProfiles = [
    { phone: "+65 8603 2918", emergencyContacts: [{ id: "DEMO-EC-1", name: "陈丽华", relation: "女儿", phone: "+65 9123 1842" }] },
    { phone: "+65 8221 4706", emergencyContacts: [{ id: "DEMO-EC-2", name: "王信昌", relation: "儿子", phone: "+65 9340 2281" }] },
    { phone: "", emergencyContacts: [] },
    { phone: "+65 8772 6405", emergencyContacts: [{ id: "DEMO-EC-4", name: "李慧敏", relation: "女儿", phone: "+65 9018 3726" }] },
  ];
  let elderlySequence = 0;
  const records = elderlyDailyCounts.flatMap((count, dayIndex) => Array.from({ length: count }, (_, itemIndex) => {
    const index = elderlySequence++;
    return { id: `DEMO-E-${String(index + 1).padStart(4, "0")}`, name: seedNames[index] || `老人${String(index + 1).padStart(3, "0")}`, registeredAt: dateAt(29 - dayIndex, `${String(8 + (itemIndex % 10)).padStart(2, "0")}:${String((itemIndex * 7) % 60).padStart(2, "0")}`), community: communityName, rooms: ["客厅", "卧室"], ...(demoContactProfiles[index] || {}) };
  }));
  let relativeSequence = 0;
  const relativeAccounts = relativeDailyCounts.flatMap((count, dayIndex) => Array.from({ length: count }, (_, itemIndex) => {
    const index = relativeSequence++;
    return { id: `DEMO-R-${String(index + 1).padStart(4, "0")}`, name: `家属${String(index + 1).padStart(3, "0")}`, registeredAt: dateAt(29 - dayIndex, `${String(8 + (itemIndex % 10)).padStart(2, "0")}:${String((itemIndex * 11) % 60).padStart(2, "0")}`), status: "正常", links: [{ elderlyId: records[index % records.length].id, relation: index % 3 === 0 ? "儿子" : "女儿" }] };
  }));
  const familyRelations = relativeAccounts.map((account, index) => ({ id: `DEMO-F-${index + 1}`, accountId: account.id, elderlyId: account.links[0].elderlyId, name: account.name, relation: account.links[0].relation, status: "正常", boundAt: dateAt(Math.max(1, 20 - index)) }));
  const tablets = records.slice(0, 24).map((record, index) => ({ id: `DEMO-T-${index + 1}`, boundElderlyId: record.id, bindingStatus: "已绑定", onlineStatus: index % 6 !== 0 ? "在线" : "离线" }));
  const sensors = records.slice(0, 20).flatMap((record, index) => [0, 1].map((roomIndex) => ({ id: `DEMO-S-${index + 1}-${roomIndex + 1}`, elderlyId: record.id, installStatus: "已安装", onlineStatus: (index + roomIndex) % 9 === 0 ? "离线" : "在线", room: roomIndex ? "卧室" : "客厅" })));
  const serviceRecords = [
    ["contact", "pending"], ["contact", "handling"], ["contact", "handled"], ["contact", "expired"],
    ["family", "pending"], ["family", "handling"], ["family", "handled"], ["family", "cancelled"],
  ].map(([type, status], index) => ({ id: `DEMO-SVC-${index + 1}`, status, requestedAt: new Date(base.getTime() - index * 3600000).toISOString(), ...(type === "family" ? { familyHelpRequestedAt: new Date(base.getTime() - index * 3600000).toISOString(), workflowStage: status === "handled" ? "family_help_handled" : status === "handling" ? "family_help_handling" : "family_help_pending", resultSummary: status === "pending" ? "等待家人处理" : "演示处理记录" } : { contactStartedAt: new Date(base.getTime() - index * 3600000).toISOString(), workflowStage: "contact_pending_confirmation" }) }));
  const activities = [
    { id: "DEMO-A-1", title: "晨间舒展课堂", startAt: `${dateKey}T09:00`, endAt: `${dateKey}T10:00`, location: "社区活动室", status: "报名中" },
    { id: "DEMO-A-2", title: "健康饮食分享", startAt: `${dateKey}T14:00`, endAt: `${dateKey}T15:30`, location: "二楼多功能厅", status: "已发布" },
    { id: "DEMO-A-3", title: "傍晚邻里茶话会", startAt: `${dateKey}T17:30`, endAt: `${dateKey}T18:30`, location: "空中花园", status: "已发布" },
  ];
  return { records, relativeAccounts, familyRelations, tablets, sensors, serviceRecords, activities };
}

function Overview({ onNavigate, onQuickAction, quickPermissions, scenario, resetSignal, scope, records: sourceRecords, relativeAccounts: sourceRelativeAccounts, familyRelations: sourceFamilyRelations, tablets: sourceTablets, sensors: sourceSensors, reminders, activities: sourceActivities, serviceRecords: sourceServiceRecords }) {
  const [updatedAt, setUpdatedAt] = useState(() => getSingaporeNowParts().dateTime);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState("");
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [showAllAttention, setShowAllAttention] = useState(false);
  const [showResolvedAttention, setShowResolvedAttention] = useState(false);
  const [selectedAttention, setSelectedAttention] = useState(null);
  const [demoAttentionState, setDemoAttentionState] = useState({});
  const [attentionState, setAttentionState] = useState({});
  const [registrationPeriod, setRegistrationPeriod] = useState(7);
  const overviewLifecycleKey = useRef(`${resetSignal}:${scenario}`);
  useEffect(() => {
    setUpdatedAt(getSingaporeNowParts().dateTime);
    setRefreshing(false);
    setRefreshNotice("");
    setQuickActionsOpen(false);
    setShowAllAttention(false);
    setShowResolvedAttention(false);
    setSelectedAttention(null);
    setDemoAttentionState({});
    setAttentionState({});
    const nextLifecycleKey = `${resetSignal}:${scenario}`;
    if (overviewLifecycleKey.current !== nextLifecycleKey) {
      overviewLifecycleKey.current = nextLifecycleKey;
    }
  }, [resetSignal, scenario]);
  const singaporeNow = getSingaporeNowParts();
  const isDemo = scenario === "demo";
  const demoData = useMemo(() => buildOverviewDemoData(singaporeNow.dateKey, scope.name), [singaporeNow.dateKey, scope.name]);
  const records = isDemo ? demoData.records : sourceRecords;
  const relativeAccounts = isDemo ? demoData.relativeAccounts : sourceRelativeAccounts;
  const familyRelations = isDemo ? demoData.familyRelations : sourceFamilyRelations;
  const tablets = isDemo ? demoData.tablets : sourceTablets;
  const sensors = isDemo ? demoData.sensors : sourceSensors;
  const activities = isDemo ? demoData.activities : sourceActivities;
  const serviceRecords = isDemo ? demoData.serviceRecords : sourceServiceRecords;
  const currentMonthKey = singaporeNow.dateKey.slice(0, 7);
  const currentElderlyIds = new Set(records.map((record) => record.id));
  const childAccounts = [...new Map(relativeAccounts.filter((account) => account.links.some((link) => currentElderlyIds.has(link.elderlyId) && ["儿子", "女儿"].includes(link.relation))).map((account) => [account.id, account])).values()];
  const periodEnd = new Date(`${singaporeNow.dateKey}T23:59:59+08:00`);
  const currentMonthStart = new Date(`${currentMonthKey}-01T00:00:00+08:00`);
  const parseRegisteredAt = (registeredAt) => registeredAt ? new Date(String(registeredAt).replace(" ", "T") + "+08:00") : null;
  const currentMonthRelativeRegistrations = childAccounts.filter((account) => {
    const registeredAt = parseRegisteredAt(account.registeredAt);
    return registeredAt && !Number.isNaN(registeredAt.getTime()) && registeredAt >= currentMonthStart && registeredAt <= periodEnd;
  }).length;
  const currentMonthElderlyRegistrations = records.filter((record) => {
    const registeredAt = parseRegisteredAt(record.registeredAt);
    return registeredAt && !Number.isNaN(registeredAt.getTime()) && registeredAt >= currentMonthStart && registeredAt <= periodEnd;
  }).length;
  const activeFamilyRelations = familyRelations.filter((relation) => relation.status === "正常");
  const boundElderlyCountByFamily = new Set(activeFamilyRelations.map((relation) => relation.elderlyId)).size;
  const familyCoverageRate = records.length ? (boundElderlyCountByFamily === records.length ? "100" : String(Math.floor((boundElderlyCountByFamily / records.length) * 1000) / 10)) : "0";
  const periodStart = new Date(`${singaporeNow.dateKey}T00:00:00+08:00`);
  periodStart.setDate(periodStart.getDate() - registrationPeriod + 1);
  const recentRelativeRegistrations = childAccounts.filter((account) => {
    const registeredAt = parseRegisteredAt(account.registeredAt);
    return registeredAt && !Number.isNaN(registeredAt.getTime()) && registeredAt >= periodStart && registeredAt <= periodEnd;
  }).length;
  const registrationTrendPoints = buildRegistrationTrend(childAccounts, registrationPeriod, singaporeNow.dateKey);
  const elderlyRegistrationTrendPoints = isDemo ? buildRegistrationTrend(records, registrationPeriod, singaporeNow.dateKey) : [];
  const scopedNames = new Set(records.map((record) => record.name));
  const demoAttentionItems = [
    { id: "DEMO-ATT-1", elderlyId: records[0]?.id, projectId: "DEMO-PROJECT", sourceRecordId: "DEMO-EM-1", type: "在线协助", elderly: records[0]?.name, description: "在线协助正在处理中", source: "在线协助", generatedAt: `${singaporeNow.dateKey} 10:20`, status: "处理中", handler: "赵亚男", callStatus: "呼叫已接通，社区人员已介入", notificationStatus: "家属通知已送达" },
    { id: "DEMO-ATT-2", elderlyId: records[1]?.id, projectId: "DEMO-PROJECT", sourceRecordId: "DEMO-INACTIVE-1", type: "无活动", elderly: records[1]?.name, description: "连续 3 小时无活动", clue: "最后活动：卧室 · 07:05", source: "无活动提醒", generatedAt: `${singaporeNow.dateKey} 10:05`, status: "待处理", inactiveHours: 3, lastActivityRoom: "卧室", lastActivityAt: `${singaporeNow.dateKey} 07:05`, matchedRule: "连续 3 小时无活动" },
    { id: "DEMO-ATT-3", elderlyId: records[2]?.id, projectId: "DEMO-PROJECT", sourceRecordId: "DEMO-SENSOR-1", type: "房间传感器离线", elderly: records[2]?.name, description: "客厅活动感知器离线", source: "房间活动传感器", generatedAt: `${singaporeNow.dateKey} 09:42`, status: "待处理", deviceName: "客厅活动感知器", deviceCode: "SN-A20-88935", validationStatus: "已离线 28 分钟" },
    { id: "DEMO-ATT-4", elderlyId: records[3]?.id, projectId: "DEMO-PROJECT", sourceRecordId: "DEMO-INACTIVE-2", type: "无活动", elderly: records[3]?.name, description: "连续 4 小时无活动", clue: "最后活动：客厅 · 05:30", source: "无活动提醒", generatedAt: `${singaporeNow.dateKey} 09:30`, status: "待处理", inactiveHours: 4, lastActivityRoom: "客厅", lastActivityAt: `${singaporeNow.dateKey} 05:30`, matchedRule: "连续 4 小时无活动" },
  ].map((item) => ({ ...item, ...(demoAttentionState[item.id] || {}) }));
  const scopedRecordIds = new Set(records.map((record) => record.id));
  const sourceAttentionItems = isDemo ? demoAttentionItems : [...overviewAttentionMock.filter((item) => scopedRecordIds.has(item.elderlyId)), ...buildInactivityTodoItems(records, sensors)].map((item) => ({ ...item, ...(attentionState[item.id] || {}) }));
  const resolvedAttentionItems = sourceAttentionItems.filter((item) => item.resolvedAt).sort((a, b) => b.resolvedAt.localeCompare(a.resolvedAt));
  const scopedAttentionItems = sourceAttentionItems.filter((item) => !item.resolvedAt)
    .filter((item) => item.type !== "通知失败")
    .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
  const availableAttentionItems = scenario === "partial" ? scopedAttentionItems.filter((item) => item.source !== "提醒事项") : scopedAttentionItems;
  const attentionItems = showResolvedAttention ? resolvedAttentionItems : scenario === "noAttention" ? [] : showAllAttention ? availableAttentionItems : availableAttentionItems.slice(0, 6);
  const validDevices = [...tablets.filter((device) => device.boundElderlyId), ...sensors.filter((device) => device.installStatus === "已安装" && device.onlineStatus !== "停用")];
  const onlineDevices = validDevices.filter((device) => device.onlineStatus === "在线").length;
  const recordIds = new Set(records.map((record) => record.id));
  const boundElderlyCount = new Set(tablets.filter((device) => device.boundElderlyId && recordIds.has(device.boundElderlyId)).map((device) => device.boundElderlyId)).size;
  const activeTablets = tablets.filter((device) => device.boundElderlyId);
  const activeSensors = sensors.filter((device) => device.installStatus === "已安装" && device.onlineStatus !== "停用");
  const deviceGroups = [
    { label: "已绑定平板", items: [{ label: "在线", value: activeTablets.filter((device) => device.onlineStatus === "在线").length, tone: "green" }, { label: "离线", value: activeTablets.filter((device) => device.onlineStatus !== "在线").length, tone: "amber" }] },
    { label: "房间感知器", items: [{ label: "在线", value: activeSensors.filter((device) => device.onlineStatus === "在线").length, tone: "green" }, { label: "离线", value: activeSensors.filter((device) => device.onlineStatus !== "在线").length, tone: "amber" }] },
  ];
  const serviceStatuses = ["待处理", "处理中", "已处理", "已失效"];
  const serviceTypeStatusGroups = ["联系动态", "请家人帮忙"].map((type) => ({ label: type, items: serviceStatuses.map((status, index) => ({ label: status, value: serviceRecords.filter((record) => getServiceAssistanceRecordType(record) === type && getServiceAssistanceStatus(record) === status).length, tone: ["amber", "blue", "indigo", "slate"][index] })) }));
  const todayActivities = activities.filter((activity) => activity.startAt?.slice(0, 10) <= singaporeNow.dateKey && activity.endAt?.slice(0, 10) >= singaporeNow.dateKey && activity.status !== "已下架").sort((a, b) => a.startAt.localeCompare(b.startAt));
  const metrics = [
    { label: "老人注册", value: isDemo ? String(records.length) : "—", unit: isDemo ? "人" : "", hint: isDemo ? "演示老人账号均包含独立 registeredAt；仅用于验收预览" : "老人档案暂无账号注册时间字段，不以档案数量代替注册数量", icon: Users },
    { label: "已关联子女账号", value: String(childAccounts.length), unit: "人", hint: "按与当前社区老人存在儿子或女儿关系的注册账号 ID 去重；未关联子女账号缺少社区归属，无法纳入", icon: HeartHandshake },
    { label: "本月新增老人", value: isDemo ? String(currentMonthElderlyRegistrations) : "—", unit: isDemo ? "人" : "", hint: isDemo ? "按演示老人账号 registeredAt 与项目当地月份统计" : "老人档案暂无账号注册时间字段，无法统计本月新增注册", icon: UserPlus },
    { label: "本月新增已关联子女", value: String(currentMonthRelativeRegistrations), unit: "人", hint: "按已关联儿子或女儿账号的 registeredAt 与项目当地月份统计，不代表未关联子女全量", icon: UserPlus },
  ];
  const quickActions = [
    { key: "elderly", label: "新增老人", icon: Users, allowed: quickPermissions.elderly },
    { key: "reminder", label: "配置老人提醒", icon: Bell, allowed: quickPermissions.reminder },
    { key: "announcement", label: "新增社区公告", icon: BookOpen, allowed: quickPermissions.announcement },
    { key: "activity", label: "发布社区活动", icon: CalendarDays, allowed: quickPermissions.activity },
  ].filter((item) => item.allowed);

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshNotice("");
    window.setTimeout(() => {
      setRefreshing(false);
      if (["partial", "allFailed"].includes(scenario)) {
        setRefreshNotice("刷新未全部成功，已保留上次成功数据与更新时间");
        return;
      }
      setUpdatedAt(getSingaporeNowParts().dateTime);
      setRefreshNotice("数据已刷新");
    }, 500);
  };
  const openAttentionSource = (item) => {
    setSelectedAttention(null);
    if (item.source === "在线协助") onNavigate({ page: "emergencyHelp", filter: `${item.elderly} · 在线协助` });
    else onNavigate({ page: "elderlyDataDashboard", filter: `${item.elderly} · ${item.type}` });
  };

  if (scenario === "noProject") {
    return (
      <>
        <div className="page-heading overview-heading overview-page-heading">
          <div><h1>运营概览</h1><p>当前账号没有可访问项目</p></div>
        </div>
        <section className="panel overview-empty-state">
          <Building2 size={34}/>
          <h3>当前账号无项目</h3>
          <p>请联系管理员分配项目和社区数据权限后再查看运营概览。</p>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="page-heading overview-heading overview-page-heading">
        <div>
          <h1>运营概览</h1>
          <div className="overview-time-meta">
            <span>最近更新：{scenario === "stale" ? "数据已过旧" : updatedAt}</span>
          </div>
        </div>
        <div className="overview-heading-actions">
          {quickActions.length > 0 && <div className="overview-quick-menu">
            <button type="button" className="secondary-button" aria-haspopup="menu" aria-expanded={quickActionsOpen} onClick={() => setQuickActionsOpen((open) => !open)}>快捷操作<ChevronDown size={15}/></button>
            {quickActionsOpen && <div className="overview-quick-popover" role="menu" aria-label="快捷操作">{quickActions.map(({ key, label, icon: Icon }) => <button type="button" role="menuitem" key={key} onClick={() => { setQuickActionsOpen(false); onQuickAction(key); }}><Icon size={16}/><span>{label}</span></button>)}</div>}
          </div>}
          <button className="secondary-button" onClick={handleRefresh} disabled={refreshing}><RefreshCw className={refreshing ? "spinning" : ""} size={15}/>{refreshing ? "刷新中" : "刷新数据"}</button>
        </div>
      </div>

      {scenario === "partial" && <div className="overview-state-banner warning"><AlertTriangle size={17}/><div><b>部分来源失败</b><span>提醒事项来源暂不可用，失败数据以“—”展示；其他正常模块继续显示。</span></div></div>}
      {scenario === "allFailed" && <div className="overview-state-banner danger"><AlertTriangle size={17}/><div><b>全部来源失败</b><span>当前无法获取运营数据，页面未将失败结果显示为 0，请稍后刷新重试。</span></div></div>}
      {scenario === "stale" && <div className="overview-state-banner warning"><FileClock size={17}/><div><b>数据过旧</b><span>当前数据已超过有效更新时间，请刷新后再用于运营判断。</span></div></div>}
      {refreshNotice && <div className="overview-refresh-notice">{refreshNotice}</div>}

      <div className="metric-grid">
        {metrics.map(({ label, value, unit, hint, icon: Icon }) => (
          <div className="metric-card" key={label}>
            <div className="metric-icon"><Icon size={20} /></div>
            <div className="metric-card-copy"><div className="admin-metric-heading"><span>{label}</span><MetricHelp label={`${label}指标说明`} content={hint}/></div><strong>{scenario === "allFailed" ? "—" : value}{scenario !== "allFailed" && unit && <em>{unit}</em>}</strong></div>
          </div>
        ))}
      </div>

      {scenario === "allFailed" ? <div className="overview-module-failed overview-statistics-failed"><AlertTriangle size={20}/><div><b>运营统计获取失败</b><span>本次未将失败结果统计为 0，请刷新后重试。</span></div></div> : <>
        <div className="overview-chart-grid">
          <section className="panel overview-chart-card overview-registration-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>注册增长</h3><MetricHelp label="注册增长口径" content={isDemo ? "演示老人和子女账号均使用独立稳定 ID 与 registeredAt；两组趋势按同一日期序列聚合，近 7 天为近 30 天尾部同源子集" : "老人档案缺少注册时间，不绘制老人趋势；子女仅统计已关联当前社区老人且关系为儿子或女儿的账号，不代表未关联子女全量"}/></div><div className="overview-period-toggle"><button className={registrationPeriod === 7 ? "active" : ""} onClick={() => setRegistrationPeriod(7)}>近 7 天</button><button className={registrationPeriod === 30 ? "active" : ""} onClick={() => setRegistrationPeriod(30)}>近 30 天</button></div></div><div className="overview-registration-summary"><span>老人注册 <b>{isDemo ? `${records.length} 人` : "—"}</b><small>{isDemo ? `本月新增 ${currentMonthElderlyRegistrations} 人` : "暂无注册时间数据"}</small></span><span>已关联子女新增 <b>{recentRelativeRegistrations} 人</b></span></div><OverviewRegistrationTrend points={registrationTrendPoints} elderlyPoints={elderlyRegistrationTrendPoints}/></section>
          <section className="panel overview-chart-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>家庭绑定</h3><MetricHelp label="家庭绑定口径" content="按当前社区有效家庭关系统计；绑定时间不作为账号注册时间"/></div><strong className="overview-chart-kpi">{activeFamilyRelations.length}<small>条有效关系</small></strong></div>{records.length ? <OverviewDonut ariaLabel="老人家庭绑定覆盖" centerValue={`${familyCoverageRate}%`} centerLabel={`${boundElderlyCountByFamily} / ${records.length} 位老人`} items={[{ label: "已有家人绑定", value: boundElderlyCountByFamily, unit: "位", tone: "blue" }, { label: "尚无家人绑定", value: Math.max(0, records.length - boundElderlyCountByFamily), unit: "位", tone: "pale" }]}/> : <div className="overview-chart-empty"><span>—</span><b>暂无老人档案</b></div>}</section>
          <section className="panel overview-chart-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>设备运行</h3><MetricHelp label="设备运行口径" content="统计已绑定平板与已安装未停用感知器；平板与感知器各用自身设备总数作为分母，停用设备不进入分母"/></div><strong className="overview-chart-kpi">{validDevices.length ? `${Math.round((onlineDevices / validDevices.length) * 100)}%` : "—"}<small>在线率</small></strong></div>{validDevices.length ? <><div className="overview-status-rows overview-device-status">{deviceGroups.map((group) => { const total = group.items.reduce((sum, item) => sum + item.value, 0); return <div key={group.label}><span>{group.label}</span><OverviewStackedBar items={group.items} total={total} ariaLabel={`${group.label}在线离线分布`}/><b>{group.items[0].value} / {total}<small>台</small></b></div>; })}</div><div className="overview-shared-legend"><span><i style={{ background: overviewChartToneColors.green }}/>在线<b>{onlineDevices}</b></span><span><i style={{ background: overviewChartToneColors.amber }}/>离线<b>{validDevices.length - onlineDevices}</b></span></div></> : <div className="overview-chart-empty"><span>—</span><b>暂无应在线有效设备</b></div>}</section>
          <section className="panel overview-chart-card service-chart-card"><div className="overview-chart-heading"><div className="overview-chart-title"><h3>服务处理</h3><MetricHelp label="服务处理口径" content="按当前社区全部服务记录的两类四态统计；联系动态与请家人帮忙各用自身记录总数作为分母"/></div><strong className="overview-chart-kpi">{serviceRecords.length}<small>条记录</small></strong></div>{serviceRecords.length ? <><div className="overview-status-rows overview-service-stacks">{serviceTypeStatusGroups.map((group) => { const total = group.items.reduce((sum, item) => sum + item.value, 0); return <div key={group.label}><span>{group.label}</span><OverviewStackedBar items={group.items} total={total} ariaLabel={`${group.label}四态分布`}/><b>{total}<small>条</small></b></div>; })}</div><div className="overview-shared-legend">{serviceStatuses.map((status, index) => <span key={status}><i style={{ background: overviewChartToneColors[["amber", "blue", "indigo", "slate"][index]] }}/>{status}<b>{serviceRecords.filter((record) => getServiceAssistanceStatus(record) === status).length}</b></span>)}</div></> : <div className="overview-chart-empty"><span>—</span><b>暂无服务记录</b></div>}</section>
        </div>
      </>}

      <div className="overview-grid overview-attention-grid">
        <section className="panel attention-panel">
          <div className="panel-title"><div><h3>{showResolvedAttention ? "已结束跟进" : "待关注事项"}</h3></div><div className="attention-heading-actions"><button className="text-button" onClick={() => setShowResolvedAttention((value) => !value)}>{showResolvedAttention ? "返回待关注" : `已结束 ${resolvedAttentionItems.length}`}</button><span className="attention-count">{showResolvedAttention ? `${resolvedAttentionItems.length} 条` : scenario === "allFailed" ? "—" : scenario === "partial" ? `已获取 ${availableAttentionItems.length} 条` : `${scenario === "noAttention" ? 0 : scopedAttentionItems.length} 条`}</span>{!showResolvedAttention && scenario !== "allFailed" && scenario !== "noAttention" && availableAttentionItems.length > 6 && <button className="text-button" onClick={() => setShowAllAttention((value) => !value)}>{showAllAttention ? "收起" : "展开全部"} <ChevronRight className={showAllAttention ? "is-expanded" : ""} size={15}/></button>}</div></div>
          {scenario === "allFailed"
            ? <div className="overview-module-failed"><AlertTriangle size={20}/><div><b>关注线索获取失败</b><span>请刷新后重试。</span></div></div>
            : attentionItems.length
              ? <div className="attention-list"><div className="attention-list-head" aria-hidden="true"><span>发生时间</span><span>事项类型</span><span>老人</span><span>事项内容 / 关键线索</span><span>状态</span><span>操作</span><span/></div>{attentionItems.map((item) => <button className="attention-row" key={item.id} onClick={() => setSelectedAttention(item)}>
                <time className="attention-time">{item.generatedAt}</time>
                <span className="attention-type" title={item.type}>{item.type}</span>
                <b className="attention-elderly" title={item.elderly}>{item.elderly}</b>
                <span className="attention-problem"><b title={item.description}>{item.description}</b>{item.clue && <small title={item.clue}>{item.clue}</small>}</span>
                <StatusTag>{item.status}</StatusTag>
                <span className="attention-detail">{item.source === "无活动提醒" ? "处理" : "详情"}</span>
                <ChevronRight size={16}/>
              </button>)}</div>
              : <div className="overview-module-empty"><ShieldCheck size={24}/><b>暂无待关注事项</b><span>当前没有尚未结束的关注线索。</span></div>}
        </section>
        <section className="panel overview-today-activities">
          <div className="panel-title"><div><h3>今日社区活动</h3></div><span className="attention-count">{todayActivities.length} 场</span></div>
          {todayActivities.length ? <div className="overview-activity-list">{todayActivities.map((activity) => <button key={activity.id} className={isDemo ? "is-demo-readonly" : ""} onClick={() => { if (!isDemo) onNavigate({ page: "activities", activityId: activity.id, filter: `${activity.title} · 今日活动` }); }}><span><b>{activity.title}</b><small>{activity.startAt.slice(11, 16)}–{activity.endAt.slice(11, 16)} · {activity.location || "地点待确认"}</small></span><StatusTag>{activity.status}</StatusTag>{!isDemo && <em>查看活动 <ChevronRight size={14}/></em>}</button>)}</div> : <div className="overview-module-empty"><CalendarDays size={24}/><b>今日暂无社区活动</b><span>当前社区在项目当地日期内没有已发布活动。</span></div>}
        </section>
      </div>
      {selectedAttention && <OverviewAttentionDrawer item={selectedAttention} contact={(() => { const elder = records.find((record) => record.id === selectedAttention.elderlyId); const emergency = getEmergencyContacts(elder || {})[0]; return { phone: elder?.phone, emergency: emergency ? `${emergency.name} · ${emergency.phone}` : "" }; })()} onClose={() => setSelectedAttention(null)} onResolve={openAttentionSource} demoMode={!selectedAttention.resolvedAt} resolved={Boolean(selectedAttention.resolvedAt)} onDemoUpdate={(id, update) => { const followUp = { id: `FOLLOW-${Date.now()}`, createdAt: getSingaporeNowParts().dateTime, operator: "赵亚男", outcome: update.outcome, note: update.note }; (isDemo ? setDemoAttentionState : setAttentionState)((current) => ({ ...current, [id]: { ...(current[id] || {}), status: update.resolve ? "已结束" : "跟进中", followUps: [...(current[id]?.followUps || []), followUp], ...(update.resolve ? { resolvedAt: followUp.createdAt, resolvedBy: "赵亚男", resolutionResult: update.note } : {}) } })); setSelectedAttention(null); }}/>}
    </>
  );
}

function getEmergencyContacts(record) {
  if (record?.emergencyContacts?.length) {
    return record.emergencyContacts.map((contact, index) => ({
      id: contact.id || `contact-${index + 1}`,
      name: contact.name || "",
      relation: contact.relation || "",
      phone: contact.phone || "",
    }));
  }
  if (record?.emergency?.name || record?.emergency?.phone) {
    return [{ id: "contact-1", name: record.emergency.name || "", relation: record.emergency.relation || "", phone: record.emergency.phone || "" }];
  }
  return [];
}

const getElderMobileAccount = (record) => record.mobileAccount?.elderlyId === record.id ? record.mobileAccount : null;

function ElderlyPage({ records, tabletDevices, projects = [], showCommunity = false, allowCreate = true, canEdit = true, canBind = true, onOpen, onManageTablet }) {
  const initialFilters = { query: "", packageType: "all", projectId: "all" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);

  const filteredRecords = useMemo(() => records.filter((record) => {
    const keyword = filters.query.trim().toLowerCase();
    const emergencyKeywords = getEmergencyContacts(record).flatMap((contact) => [contact.name, contact.phone, contact.relation]);
    const keywordMatched = !keyword || [
      record.name, record.phone, record.project, record.community,
      formatSingaporeAddressText(record), ...emergencyKeywords,
    ].join(" ").toLowerCase().includes(keyword);
    const packageMatched = filters.packageType === "all" || (record.packageType || "unconfigured") === filters.packageType;
    const recordProjectId = record.projectId || projects.find((project) => [record.project, record.community].includes(project.name))?.id || "";
    const projectMatched = filters.projectId === "all" || recordProjectId === filters.projectId;
    return keywordMatched && packageMatched && projectMatched;
  }), [records, filters]);

  return (
    <>
      <div className="page-heading">
        <div><h1>老人档案</h1><p>{showCommunity ? "查看所有社区老人档案及所属社区" : "维护当前社区老人的基础资料和服务关系，进入详情页定义家庭空间并管理设备"}</p></div>
        {allowCreate && <button className="primary-button" onClick={() => onOpen("create")}><Plus size={16}/>新增老人</button>}
      </div>
      <section className="panel management-panel elderly-management">
        <div className="filters elderly-filters">
          <label>
            <span>关键字</span>
            <div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters({ ...draftFilters, query: event.target.value })} placeholder="姓名、手机号或地址" /></div>
          </label>
          <label><span>套餐类型</span><select className="select-control filter-select wide" value={draftFilters.packageType} onChange={(event) => setDraftFilters({ ...draftFilters, packageType: event.target.value })}><option value="all">全部套餐类型</option>{elderlyPackageCatalog.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          {showCommunity && <label><span>所属社区</span><select className="select-control filter-select wide" value={draftFilters.projectId} onChange={(event) => setDraftFilters({ ...draftFilters, projectId: event.target.value })}><option value="all">全部社区</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
          <div className="filter-actions">
            <button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button>
            <button className="secondary-button" onClick={() => { setDraftFilters(initialFilters); setFilters(initialFilters); }}><RefreshCw size={15}/>重置</button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="elderly-table">
            <thead><tr><th>老人信息</th>{showCommunity && <th>所属社区</th>}<th>联系电话 / 居住地址</th><th>移动端注册</th><th>套餐类型</th><th>平板状态</th><th>房间活动传感器</th><th className="sticky-right">操作</th></tr></thead>
            <tbody>
              {filteredRecords.map((record) => {
                const tablet = tabletDevices.find((device) => device.boundElderlyId === record.id && (!record.projectId || device.projectId === record.projectId));
                const mobileAccount = getElderMobileAccount(record);
                return (
                  <tr key={record.id}>
                    <td><button className="elderly-name-cell" onClick={() => onOpen("view", record)}><span className="person-avatar">{record.name.slice(-1)}</span><span><b>{record.name}</b><small>{record.gender} · {record.age} 岁</small></span></button></td>
                    {showCommunity && <td><b>{projects.find((project) => project.id === record.projectId)?.name || record.community || "未归属社区"}</b></td>}
                    <td><div className="stacked-cell"><b>{record.phone || "待补充"}</b><small><ElderlyAddress record={record}/></small></div></td>
                    <td><div className="stacked-cell"><StatusTag>{mobileAccount ? "已注册" : "未获取"}</StatusTag><small>{mobileAccount?.registeredAt || "注册时间未获取"}</small></div></td>
                    <td><StatusTag>{getElderlyPackageLabel(record.packageType)}</StatusTag></td>
                    <td><div className="stacked-cell">{tablet ? <TabletOnlineStatusTag>{tablet.onlineStatus}</TabletOnlineStatusTag> : <StatusTag>待绑定</StatusTag>}{!tablet && <small>尚未绑定平板</small>}</div></td>
                    <td><StatusTag>{record.device}</StatusTag></td>
                    <td className="sticky-right elderly-actions">
                      <button className="table-action" onClick={() => onOpen("view", record)}>详情</button>
                      {canEdit && <button className="table-action" onClick={() => onOpen("edit", record)}>编辑</button>}
                      {canBind && tablet && <button className="table-action" onClick={() => onManageTablet(record)}>管理绑定</button>}
                    </td>
                  </tr>
                );
              })}
              {!filteredRecords.length && <tr><td colSpan={showCommunity ? 8 : 7}><div className="empty-state"><Search size={24}/><b>未找到匹配的老人档案</b><span>请调整筛选条件后重新查询</span></div></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pagination"><span>当前展示 {filteredRecords.length} 条数据</span><div><button className="select-button">20 条/页 <ChevronDown size={14}/></button><button className="page-arrow" disabled><ChevronLeft size={15}/></button><button className="page-number active">1</button><button className="page-arrow" disabled><ChevronRight size={15}/></button></div></div>
      </section>
    </>
  );
}

const activityTimeToMinutes = (time) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const formatActivityMinutes = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours} 小时 ${String(rest).padStart(2, "0")} 分` : `${rest} 分钟`;
};

function DailyRoomActivityPanel({ record, sensors }) {
  const sessions = dailyRoomActivity[record.id] || [];
  const installedRooms = [...new Set(sensors.filter((sensor) => sensor.installStatus === "已安装").map((sensor) => sensor.room))];
  const rooms = record.rooms?.filter((room) => installedRooms.includes(room)) || [];
  const totalMinutes = sessions.reduce((total, item) => total + activityTimeToMinutes(item.end) - activityTimeToMinutes(item.start), 0);
  const recentSessions = [...sessions].sort((a, b) => activityTimeToMinutes(b.start) - activityTimeToMinutes(a.start)).slice(0, 4);
  return <section className="panel daily-room-activity-panel">
    <div className="panel-title"><div><h3>今日房间活动</h3></div><span className="activity-date">今天 · 2026年7月17日</span></div>
    {sessions.length ? <div className="daily-activity-body">
      <div className="activity-summary-strip compact">
        <div><span>首次活动</span><b>{sessions[0].start}</b></div>
        <div><span>最近活动</span><b>{sessions[sessions.length - 1].end}</b></div>
        <div><span>累计活跃时段</span><b>{formatActivityMinutes(totalMinutes)}</b></div>
        <div><span>涉及房间</span><b>{new Set(sessions.map((item) => item.room)).size} 个</b></div>
      </div>
      <div className="activity-visual-grid">
        <div className="room-activity-timeline" role="img" aria-label={`${record.name}今日在不同房间的活动时间轴`}>
          <div className="timeline-axis"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
          {rooms.map((room, index) => {
            const roomSessions = sessions.filter((item) => item.room === room);
            const roomMinutes = roomSessions.reduce((total, item) => total + activityTimeToMinutes(item.end) - activityTimeToMinutes(item.start), 0);
            return <div className="room-timeline-row" key={room}>
              <div className="room-timeline-label"><span className={`room-color-dot tone-${index % 4}`}/><b>{room}</b><small>{formatActivityMinutes(roomMinutes)}</small></div>
              <div className="room-timeline-track">{roomSessions.map((item) => {
                const start = activityTimeToMinutes(item.start);
                const duration = activityTimeToMinutes(item.end) - start;
                return <span className={`activity-segment tone-${index % 4}`} key={`${room}-${item.start}`} style={{ left: `${start / 14.4}%`, width: `${Math.max(duration / 14.4, 0.8)}%` }} title={`${room} ${item.start}–${item.end}`}><i/></span>;
              })}</div>
            </div>;
          })}
        </div>
        <div className="recent-activity-list"><div className="recent-activity-heading"><b>最近活动记录</b><span>时间</span></div>{recentSessions.map((item, index) => <div key={`${item.room}-${item.start}`}><span className={`room-color-dot tone-${Math.max(0, rooms.indexOf(item.room)) % 4}`}/><b>{item.room}</b><small>{item.start}–{item.end}</small>{index === 0 && <StatusTag>最近</StatusTag>}</div>)}</div>
      </div>
      <p className="activity-data-note">活动时段由房间传感器检测结果汇总，仅反映对应房间出现活动，不用于识别具体人物或动作。</p>
    </div> : <div className="space-empty-state"><Activity size={28}/><h4>今日暂无房间活动记录</h4><p>设备正常上报后，将在这里展示不同房间的活动时间。</p></div>}
  </section>;
}

function InactivityReminderPanel({ rule }) {
  return <section className="panel inactivity-reminder-panel">
    <div className="panel-title"><div><h3>无活动轻提醒</h3></div><StatusTag>使用全局规则</StatusTag></div>
    <div className="inactivity-rule-summary">
      <span className="inactivity-rule-icon"><Bell size={20}/></span>
      <div><b>{rule.enabled ? `连续 ${rule.thresholdHours} 小时无活动` : "暂未启用提醒规则"}</b><small>{rule.enabled ? `监测时段 ${rule.startTime}–${rule.endTime} · 仅后台提醒` : "启用后仅作为轻度关注线索，不触发老人端警报"}</small></div>
      <StatusTag>{rule.enabled ? "已启用" : "未启用"}</StatusTag>
      <div className="inactivity-current-status"><span>当前状态</span><StatusTag>{rule.status}</StatusTag></div>
    </div>
    <div className="inactivity-history"><div className="inactivity-history-head"><b>提醒记录</b><span>最近 7 天</span></div>{rule.history?.length ? rule.history.map((item) => <div className="inactivity-history-row" key={item.id}><div><b>{item.triggeredAt}</b><small>触发时间</small></div><div><b>{item.lastActivity}</b><small>最后活动</small></div><div><b>{item.duration}</b><small>无活动时长</small></div><div><StatusTag>{item.status}</StatusTag><small>{item.status === "已恢复" ? `恢复活动 ${item.recoveredAt}` : "等待后台查看"}</small></div></div>) : <div className="inactivity-history-empty">最近 7 天没有生成无活动提醒</div>}</div>
    <div className="inactivity-rule-note"><ShieldCheck size={16}/><span>仅当已安装的房间传感器正常在线时判断无活动；设备离线时只生成房间传感器离线提醒，不生成老人无活动提醒。</span></div>
  </section>;
}

const elderlyStatisticsPeriods = [
  { value: "today", label: "今日" },
  { value: "7days", label: "近 7 天" },
  { value: "30days", label: "近 30 天" },
];

const activityStatisticsMock = {
  today: { lastActivity: "15:06", activityCount: "8 次", inactiveDuration: "1 小时 52 分", completeness: "98%", trend: [18, 32, 46, 29, 58, 44, 63, 52], labels: ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"] },
  "7days": { lastActivity: "今天 15:06", activityCount: "61 次", inactiveDuration: "1 小时 52 分", completeness: "97%", trend: [54, 62, 48, 71, 66, 58, 76], labels: ["10/16", "10/17", "10/18", "10/19", "10/20", "10/21", "10/22"] },
  "30days": { lastActivity: "今天 15:06", activityCount: "258 次", inactiveDuration: "1 小时 52 分", completeness: "95%", trend: [62, 48, 73, 56, 68, 79, 64, 82, 72, 76], labels: ["第1周", "", "第2周", "", "第3周", "", "第4周", "", "", "今日"] },
};

const screenStatisticsMock = {
  today: { onlineDuration: "9 小时 18 分", activeDuration: "2 小时 36 分", useCount: "34 次", lastOperation: "15:18", trend: [22, 35, 28, 53, 44, 68, 57, 39], labels: ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"] },
  "7days": { onlineDuration: "64 小时 12 分", activeDuration: "17 小时 48 分", useCount: "226 次", lastOperation: "今天 15:18", trend: [48, 56, 62, 51, 68, 73, 66], labels: ["10/16", "10/17", "10/18", "10/19", "10/20", "10/21", "10/22"] },
  "30days": { onlineDuration: "276 小时 40 分", activeDuration: "71 小时 25 分", useCount: "938 次", lastOperation: "今天 15:18", trend: [45, 58, 52, 69, 61, 76, 67, 72, 64, 79], labels: ["第1周", "", "第2周", "", "第3周", "", "第4周", "", "", "今日"] },
};

function StatisticsMetricGrid({ items, muted = false }) {
  return <div className={`elderly-statistics-metrics ${muted ? "is-muted" : ""}`}>{items.map((item) => <div key={item.label}><div className="admin-metric-heading"><span>{item.label}</span>{item.help && <MetricHelp label={`${item.label}指标说明`} content={item.help}/>}</div><b>{item.value}</b><small>{item.note}</small></div>)}</div>;
}

function StatisticsTrendChart({ title, description, values, labels, tone = "blue" }) {
  return <section className="statistics-chart-card"><div className="statistics-card-heading"><div><h4>{title}</h4><p>{description}</p></div></div><div className={`statistics-bar-chart tone-${tone}`} role="img" aria-label={title}>{values.map((value, index) => <div className="statistics-bar-item" key={`${labels[index]}-${index}`}><span className="statistics-bar-value">{value}</span><i style={{ height: `${Math.max(value, 8)}%` }}/><small>{labels[index]}</small></div>)}</div></section>;
}

function StatisticsDistribution({ title, description, items, tone = "blue" }) {
  return <section className="statistics-chart-card"><div className="statistics-card-heading"><div><h4>{title}</h4><p>{description}</p></div></div><div className={`statistics-distribution-list tone-${tone}`}>{items.map((item) => <div key={item.label}><span>{item.label}</span><div><i style={{ width: `${item.value}%` }}/></div><b>{item.value}%</b></div>)}</div></section>;
}

function StatisticsEmptyState({ type, scenario, scope = "elderly" }) {
  const offline = scenario === "offline";
  const emptyCopy = scope === "community" ? "当前社区本周期没有有效数据；后续产生记录后将恢复汇总趋势和分布。" : "本页只展示当前老人的数据；产生有效记录后，将在这里展示趋势、分布和异常记录。";
  return <div className="statistics-empty-state"><span>{offline ? <AlertTriangle size={24}/> : type === "activity" ? <Activity size={24}/> : <MonitorSmartphone size={24}/>}</span><h4>{offline ? "设备离线，当前数据不足" : "当前周期暂无统计数据"}</h4><p>{offline ? (type === "activity" ? "房间活动传感器恢复在线并持续上报后，将重新生成老人维度统计。" : "老人平板恢复在线并产生操作记录后，将重新生成屏幕使用统计。") : emptyCopy}</p></div>;
}

function CommunityElderlyUsageOverview({ communityName, records, tablets, sensors, view, onViewChange, onOpenElderly, inactivityRule }) {
  const { type, period, scenario } = view;
  const inactivityRecordsRef = useRef(null);
  const setView = (patch) => onViewChange((current) => ({ ...current, ...patch }));
  const periodLabel = elderlyStatisticsPeriods.find((item) => item.value === period)?.label || "今日";
  const durationByPeriod = { today: 156, "7days": 1068, "30days": 4285 };
  const countByPeriod = { today: 34, "7days": 226, "30days": 938 };
  const activityData = activityStatisticsMock[period];
  const screenData = screenStatisticsMock[period];

  const screenRows = records.map((record, index) => {
    const tablet = tablets.find((item) => item.boundElderlyId === record.id);
    let status = "活跃";
    if (scenario === "empty") status = "无记录";
    else if (scenario === "offline") status = "设备离线 / 不足";
    else if (!tablet || !tablet.boundElderlyId || tablet.onlineStatus !== "在线") status = "设备离线 / 不足";
    else if (!(tablet.usageRecords || []).length) status = "无记录";
    const lowUsage = status === "活跃" && (tablet?.usageRecords || []).length <= 1;
    return {
      record,
      status,
      lowUsage,
      activeMinutes: status === "活跃" ? durationByPeriod[period] + index * 17 : null,
      useCount: status === "活跃" ? countByPeriod[period] + index * 5 : null,
      lastActive: status === "活跃" ? (index ? `今天 ${String(14 - index).padStart(2, "0")}:36` : "今天 15:18") : "—",
    };
  });
  const activeScreenRows = screenRows.filter((item) => item.status === "活跃");
  const screenAttentionRows = screenRows.filter((item) => item.status !== "活跃" || item.lowUsage);
  const averageMinutes = activeScreenRows.length ? Math.round(activeScreenRows.reduce((sum, item) => sum + item.activeMinutes, 0) / activeScreenRows.length) : null;
  const totalUseCount = activeScreenRows.reduce((sum, item) => sum + item.useCount, 0);

  const activityRows = records.map((record) => {
    const installedSensors = sensors.filter((item) => item.elderlyId === record.id && item.installStatus === "已安装");
    let status = "正常";
    if (scenario === "empty") status = "无数据";
    else if (scenario === "offline") status = "设备离线";
    else if (!installedSensors.length) status = "无数据";
    else if (installedSensors.some((item) => item.onlineStatus !== "在线")) status = "设备离线";
    else if (Number(record.id.slice(-1)) % 2 === 0) status = "低活动";
    return { record, installedSensors, status, lastActivity: installedSensors[0]?.lastActivity || "—" };
  });
  const activityAttentionRows = activityRows.filter((item) => item.status !== "正常");
  const installedSensorCount = activityRows.reduce((sum, item) => sum + item.installedSensors.length, 0);
  const onlineSensorCount = activityRows.reduce((sum, item) => sum + item.installedSensors.filter((sensor) => sensor.onlineStatus === "在线").length, 0);
  const screenMetrics = [
    { label: "有效数据覆盖", value: `${activeScreenRows.length} / ${records.length}`, note: "有效老人 / 当前社区老人", help: "分子为本周期产生有效屏幕操作的老人，分母为当前社区老人；无记录、未激活和离线设备不计入有效人数。" },
    { label: "活跃", value: `${activeScreenRows.length} 位`, note: "当前周期产生有效操作" },
    { label: "无记录", value: `${screenRows.filter((item) => item.status === "无记录").length} 位`, note: "设备在线但无有效操作" },
    { label: "设备离线 / 不足", value: `${screenRows.filter((item) => item.status === "设备离线 / 不足").length} 位`, note: "不进入人均时长分母" },
    { label: "人均活跃时长", value: averageMinutes === null ? "—" : `${Math.floor(averageMinutes / 60)} 小时 ${averageMinutes % 60} 分`, note: `仅计 ${activeScreenRows.length} 位有效老人` },
    { label: "使用次数", value: activeScreenRows.length ? `${totalUseCount} 次` : "—", note: `${periodLabel}有效操作会话` },
    { label: "最近活跃", value: activeScreenRows[0]?.lastActive || "—", note: "社区内最近有效操作" },
  ];
  const activityMetrics = [
    { label: "有效传感器覆盖", value: `${onlineSensorCount} / ${installedSensorCount}`, note: "在线 / 已安装传感器", help: "分子为当前在线传感器，分母为当前社区已安装传感器；离线设备不进入有效活动判断。" },
    { label: "正常", value: `${activityRows.filter((item) => item.status === "正常").length} 位`, note: "活动记录在常规范围" },
    { label: "低活动", value: `${activityRows.filter((item) => item.status === "低活动").length} 位`, note: "需运营结合记录关注" },
    { label: "无数据", value: `${activityRows.filter((item) => item.status === "无数据").length} 位`, note: "不进入有效统计" },
    { label: "设备离线", value: `${activityRows.filter((item) => item.status === "设备离线").length} 位`, note: "不判断为老人无活动" },
  ];
  const featureDistribution = [{ label: "家庭相册", value: 31 }, { label: "留言", value: 24 }, { label: "提醒", value: 18 }, { label: "社区活动", value: 12 }, { label: "直播", value: 8 }, { label: "服务沟通", value: 7 }];
  const roomDistribution = [{ label: "客厅", value: 43 }, { label: "卧室", value: 32 }, { label: "厨房", value: 25 }];
  const isNormal = scenario === "normal";
  const attentionRows = type === "screen" ? screenAttentionRows : activityAttentionRows;

  return <section className="panel community-usage-overview">
    <div className="statistics-toolbar community-usage-toolbar">
      <div className="statistics-type-tabs" role="tablist" aria-label="社区老人使用统计类型"><button className={type === "activity" ? "active" : ""} onClick={() => setView({ type: "activity" })}><Activity size={15}/>活动情况</button><button className={type === "screen" ? "active" : ""} onClick={() => setView({ type: "screen" })}><MonitorSmartphone size={15}/>屏幕使用</button></div>
      <div className="statistics-toolbar-controls"><div className="statistics-period-tabs" role="tablist" aria-label="统计周期">{elderlyStatisticsPeriods.map((item) => <button className={period === item.value ? "active" : ""} key={item.value} onClick={() => setView({ period: item.value })}>{item.label}</button>)}</div><label className="statistics-scenario-select"><span>数据状态</span><select value={scenario} onChange={(event) => setView({ scenario: event.target.value })}><option value="normal">常规</option><option value="empty">无数据</option><option value="offline">设备离线</option></select></label></div>
    </div>
    {type === "activity" && <div className="community-inactivity-toolbar"><div><b>无活动告警摘要</b><span>{inactivityRule?.enabled ? `连续 ${inactivityRule.thresholdHours} 小时无活动 · ${inactivityRule.startTime}–${inactivityRule.endTime} · 当前社区` : "策略已停用"}</span></div><div><span className="toolbar-hint">规则由平台管理端配置</span><button className="text-button" onClick={() => inactivityRecordsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>查看记录 <ChevronRight size={15}/></button></div></div>}
    <div className="statistics-context"><div><b>{type === "activity" ? "活动情况" : "屏幕使用"}</b><span>{periodLabel} · 仅当前社区</span></div><StatusTag>{scenario === "normal" ? "数据正常" : scenario === "empty" ? "无数据" : "数据不足"}</StatusTag></div>
    <StatisticsMetricGrid items={type === "screen" ? screenMetrics : activityMetrics} muted={!isNormal}/>
    {isNormal ? <div className="statistics-grid two-columns">{type === "screen" ? <><StatisticsTrendChart title="社区屏幕使用趋势" description={`${periodLabel}有效操作会话分布`} values={screenData.trend} labels={screenData.labels} tone="violet"/><StatisticsDistribution title="功能使用分布" description="按有效操作次数汇总" items={featureDistribution} tone="violet"/></> : <><StatisticsTrendChart title="社区活动趋势" description={`${periodLabel}检测到活动的次数变化`} values={activityData.trend} labels={activityData.labels}/><StatisticsDistribution title="房间分布" description="各房间检测到活动的占比" items={roomDistribution} tone="teal"/></>}</div> : <StatisticsEmptyState type={type} scenario={scenario} scope="community"/>}
    {type === "activity" && <section ref={inactivityRecordsRef} className="statistics-records community-inactivity-records"><div className="statistics-card-heading"><div><h4>无活动记录</h4><p>每位老人独立记录，设备离线不计为无活动</p></div><span className="result-count">共 {buildInactivityTodoItems(records, sensors).length} 条</span></div><div className="inactivity-record-list">{buildInactivityTodoItems(records, sensors).map((item) => <button key={item.id} onClick={() => onOpenElderly(records.find((record) => record.name === item.elderly) || records[0])}><span><b>{item.elderly} · {item.description}</b><small>{item.clue} · {item.status}</small></span><em>查看统计 <ChevronRight size={14}/></em></button>)}</div></section>}
    <section className="statistics-records community-usage-attention"><div className="statistics-card-heading"><div><h4>关注老人</h4><p>{type === "screen" ? "低频使用、无记录或设备数据不足" : "低活动、无数据或传感器离线"}；点击老人查看单人统计</p></div><span className="result-count">共 {attentionRows.length} 位</span></div>
      <div className="statistics-record-table community-usage-table"><div className="statistics-record-head"><span>老人</span><span>当前状态</span><span>数据摘要</span><span>最近记录</span><span>操作</span></div>{attentionRows.map((item) => { const status = item.status; const summary = type === "screen" ? (item.lowUsage ? "本周期使用频率偏低" : status === "无记录" ? "设备在线但无有效操作" : "平板离线或未完成激活") : status === "低活动" ? "活动次数低于社区关注阈值" : status === "无数据" ? "未安装传感器或无有效上报" : "传感器离线，不判断无活动"; return <div key={item.record.id}><button className="name-link" onClick={() => onOpenElderly(item.record)}>{item.record.name}</button><StatusTag>{item.lowUsage ? "低频使用" : status}</StatusTag><span>{summary}</span><span>{type === "screen" ? item.lastActive : item.lastActivity}</span><button className="table-action" onClick={() => onOpenElderly(item.record)}>查看统计</button></div>; })}{!attentionRows.length && <div className="community-usage-no-attention"><ShieldCheck size={18}/><span>当前周期没有需要关注的老人</span></div>}</div>
    </section>
    <div className="community-usage-definition"><ShieldCheck size={16}/><p>{type === "screen" ? "人均活跃时长仅以产生有效屏幕操作的老人为分母；无记录、未激活和离线设备不纳入人均值。" : "活动数据只表示房间传感器检测到活动；无数据和设备离线不进入有效分母，也不能解读为健康或安全结论。"}</p></div>
  </section>;
}

function ElderlyDataDashboardPage(props) {
  return <><div className="page-heading"><div><h1>老人使用分析</h1><p>查看当前社区老人活动情况、屏幕使用、设备数据与趋势分析</p></div></div><CommunityElderlyUsageOverview {...props}/></>;
}

const buildDeviceAlertPolicyRows = ({ inactivityRule, offlineRule }) => [{
  id: "room-activity-sensor:inactivity",
  deviceTypeId: "room-activity-sensor",
  deviceType: "房间活动传感器",
  eventId: "inactivity",
  eventName: "连续无活动",
  eventDescription: "房间活动判断",
  condition: inactivityRule.enabled ? `连续 ${inactivityRule.thresholdHours} 小时无活动` : "已停用",
  monitoringPeriod: `${inactivityRule.startTime}–${inactivityRule.endTime}`,
  resultName: "后台待关注",
  resultDescription: "不触发平板、电话或联系人通知",
  enabled: inactivityRule.enabled,
}, {
  id: "all-devices:offline",
  deviceTypeId: "all-devices",
  deviceType: "已安装并绑定设备",
  eventId: "offline",
  eventName: "设备离线",
  eventDescription: "连续未收到可靠上报",
  condition: offlineRule.enabled ? `连续 ${offlineRule.thresholdValue} ${offlineRule.thresholdUnit}未上报` : "已停用（未配置阈值）",
  monitoringPeriod: "全天",
  resultName: "后台设备告警",
  resultDescription: "不自动电话或通知联系人",
  enabled: offlineRule.enabled,
}];

function DeviceAlertPoliciesPage({ communities, communityId, policies, appliedDeviceCount, canEdit, onCommunityChange, onEdit }) {
  const policyRows = useMemo(() => Array.from(new Map(policies.map((policy) => [`${policy.deviceTypeId}:${policy.eventId}`, policy])).values()), [policies]);
  const deviceTypes = useMemo(() => [...new Set(policyRows.map((policy) => policy.deviceType))], [policyRows]);
  return <>
    <div className="page-heading"><div><h1>设备告警策略</h1><p>由平台按社区配置设备数据判断规则，社区运营端仅查看业务关注结果</p></div><label className="top-context-select"><span>配置社区</span><select value={communityId} onChange={(event) => onCommunityChange(event.target.value)}>{communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select></label></div>
    <div className="platform-metric-grid device-alert-policy-metrics" aria-label="设备告警策略概览">
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>策略应用设备数</span><MetricHelp label="策略应用设备数说明" content="统计当前社区已启用且已完成配置的策略所覆盖的有效设备，并按设备 ID 去重；同一设备命中多条策略只计 1 台。"/></div><b>{appliedDeviceCount}<small> 台</small></b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>已有策略</span><MetricHelp label="已有策略指标说明" content="按设备类型和事件去重后的当前社区策略数量"/></div><b>{policyRows.length}<small> 条</small></b></div>
      <div className="platform-metric-card"><div className="admin-metric-heading"><span>已启用</span><MetricHelp label="已启用指标说明" content="当前社区正在生效的策略数量"/></div><b>{policyRows.filter((policy) => policy.enabled).length}<small> 条</small></b></div>
    </div>
    <section className="panel device-alert-policy-panel">
      <div className="table-scroll"><table className="device-alert-policy-table"><thead><tr><th>设备类型</th><th>事件</th><th>触发条件</th><th>监测时段</th><th>告警结果</th><th>状态</th><th className="sticky-right">操作</th></tr></thead><tbody>{policyRows.map((policy) => <tr key={policy.id}><td><b>{policy.deviceType}</b></td><td><div className="stacked-cell"><b>{policy.eventName}</b><small>{policy.eventDescription}</small></div></td><td><b>{policy.condition}</b></td><td>{policy.monitoringPeriod}</td><td><div className="stacked-cell"><b>{policy.resultName}</b><small>{policy.resultDescription}</small></div></td><td><StatusTag>{policy.enabled ? "已启用" : "已停用"}</StatusTag></td><td className="sticky-right">{canEdit ? <button className="table-action" onClick={() => onEdit(policy)}>设置策略</button> : <span className="muted-action">仅查看</span>}</td></tr>)}{!policyRows.length && <tr><td colSpan="7"><div className="empty-table-state">当前社区暂无告警策略</div></td></tr>}</tbody></table></div>
    </section>
  </>;
}

function ElderlyDataStatisticsPanel({ record, sensors }) {
  const [type, setType] = useState("activity");
  const [period, setPeriod] = useState("today");
  const [scenario, setScenario] = useState("normal");
  const activityData = activityStatisticsMock[period];
  const screenData = screenStatisticsMock[period];
  const hasOfflineSensor = sensors.some((sensor) => sensor.onlineStatus === "离线");
  const isNormal = scenario === "normal";
  const mutedMetrics = scenario !== "normal";
  const activityMetrics = isNormal ? [
    { label: "今日最后活动时间", value: activityData.lastActivity, note: "最近检测到房间活动" },
    { label: "今日活动次数", value: activityData.activityCount, note: "按连续活动时段合并" },
    { label: "连续未活动时长", value: activityData.inactiveDuration, note: "截至当前统计时间" },
    { label: "传感器数据完整度", value: activityData.completeness, note: "已安装设备上报完整度" },
  ] : [
    { label: "今日最后活动时间", value: "—", note: "暂无可用记录" },
    { label: "今日活动次数", value: "—", note: "暂无可用记录" },
    { label: "连续未活动时长", value: "—", note: "无法计算" },
    { label: "传感器数据完整度", value: scenario === "offline" ? "不足" : "—", note: scenario === "offline" ? "存在设备离线" : "暂无上报" },
  ];
  const screenMetrics = isNormal ? [
    { label: "今日在线时长", value: screenData.onlineDuration, note: "平板保持在线的累计时长" },
    { label: "屏幕活跃时长", value: screenData.activeDuration, note: "屏幕点亮且产生操作" },
    { label: "使用次数", value: screenData.useCount, note: "本周期有效操作会话" },
    { label: "最近一次操作时间", value: screenData.lastOperation, note: "老人端最近有效操作" },
  ] : [
    { label: "今日在线时长", value: "—", note: "暂无可用记录" },
    { label: "屏幕活跃时长", value: "—", note: "暂无可用记录" },
    { label: "使用次数", value: "—", note: "暂无可用记录" },
    { label: "最近一次操作时间", value: "—", note: scenario === "offline" ? "平板当前离线" : "暂无操作" },
  ];
  const roomDistribution = [{ label: "客厅", value: 43 }, { label: "卧室", value: 32 }, { label: "厨房", value: 25 }];
  const timeDistribution = [{ label: "清晨 06–09", value: 18 }, { label: "上午 09–12", value: 34 }, { label: "下午 12–18", value: 38 }, { label: "夜间 18–24", value: 10 }];
  const featureDistribution = [{ label: "家庭相册", value: 31 }, { label: "留言", value: 24 }, { label: "提醒", value: 18 }, { label: "社区活动", value: 12 }, { label: "直播", value: 8 }, { label: "服务沟通", value: 7 }];
  return <div className="elderly-data-statistics elderly-detail-content">
    <section className="panel statistics-shell">
      <div className="statistics-toolbar">
        <div className="statistics-type-tabs" role="tablist" aria-label="统计类型"><button className={type === "activity" ? "active" : ""} onClick={() => setType("activity")}><Activity size={15}/>活动情况</button><button className={type === "screen" ? "active" : ""} onClick={() => setType("screen")}><MonitorSmartphone size={15}/>屏幕使用</button></div>
        <div className="statistics-toolbar-controls"><div className="statistics-period-tabs" role="tablist" aria-label="统计周期">{elderlyStatisticsPeriods.map((item) => <button className={period === item.value ? "active" : ""} key={item.value} onClick={() => setPeriod(item.value)}>{item.label}</button>)}</div><label className="statistics-scenario-select"><span>数据状态</span><select value={scenario} onChange={(event) => setScenario(event.target.value)}><option value="normal">正常</option><option value="empty">暂无数据</option><option value="offline">设备离线 / 数据不足</option></select></label></div>
      </div>
      <div className="statistics-context"><div><b>{type === "activity" ? "活动情况" : "屏幕使用"}</b><span>{record.name} · 当前老人数据</span></div><StatusTag>{scenario === "normal" ? (hasOfflineSensor && type === "activity" ? "部分设备离线" : "数据正常") : scenario === "empty" ? "暂无数据" : "数据不足"}</StatusTag></div>
      {type === "activity" ? <>
        <StatisticsMetricGrid items={activityMetrics} muted={mutedMetrics}/>
        {isNormal ? <>
          <div className="statistics-grid two-columns"><StatisticsTrendChart title="活动趋势" description="统计周期内检测到活动的次数变化" values={activityData.trend} labels={activityData.labels}/><StatisticsDistribution title="房间分布" description="各房间检测到活动的占比" items={roomDistribution}/></div>
          <div className="statistics-grid two-columns"><StatisticsDistribution title="时段分布" description="按活动发生时间汇总" items={timeDistribution} tone="teal"/><section className="statistics-chart-card statistics-clarification"><div className="statistics-card-heading"><div><h4>统计口径说明</h4><p>避免将设备数据误解为人物行为或健康结论</p></div></div><div><ShieldCheck size={18}/><p>活动传感器只表示对应房间检测到活动，不能判断具体人物、具体动作、跌倒、睡眠或任何健康结论。</p></div></section></div>
          <section className="statistics-records"><div className="statistics-card-heading"><div><h4>长时间无活动或夜间活动记录</h4><p>仅作为运营关注线索，不作为安全或健康判断</p></div></div><div className="statistics-record-table"><div className="statistics-record-head"><span>发生时间</span><span>记录类型</span><span>关联房间</span><span>持续/发生时段</span><span>状态</span></div><div><span>2026-10-21 18:24</span><b>长时间无活动</b><span>全部房间</span><span>3 小时 04 分</span><StatusTag>已恢复</StatusTag></div><div><span>2026-10-19 23:18</span><b>夜间活动</b><span>客厅</span><span>23:18–23:31</span><StatusTag>已记录</StatusTag></div></div></section>
        </> : <StatisticsEmptyState type="activity" scenario={scenario}/>}
      </> : <>
        <StatisticsMetricGrid items={screenMetrics} muted={mutedMetrics}/>
        {isNormal ? <>
          <div className="statistics-grid two-columns"><StatisticsTrendChart title="使用趋势" description="统计周期内屏幕活跃时长变化" values={screenData.trend} labels={screenData.labels} tone="violet"/><StatisticsDistribution title="功能使用分布" description="按有效操作次数统计" items={featureDistribution} tone="violet"/></div>
          <div className="statistics-grid two-columns"><section className="statistics-chart-card statistics-summary-card"><div className="statistics-card-heading"><div><h4>音视频通话</h4><p>当前统计周期内的有效通话</p></div></div><div className="statistics-call-summary"><div><span>通话次数</span><b>{period === "today" ? "3 次" : period === "7days" ? "18 次" : "76 次"}</b></div><div><span>累计时长</span><b>{period === "today" ? "42 分钟" : period === "7days" ? "3 小时 26 分" : "14 小时 18 分"}</b></div></div></section><section className="statistics-chart-card statistics-summary-card"><div className="statistics-card-heading"><div><h4>提醒确认率</h4><p>已到时间提醒中由老人完成确认的比例</p></div></div><div className="statistics-confirmation"><div><b>86%</b><span>已确认 6 次 / 应确认 7 次</span></div><div><i style={{ width: "86%" }}/></div></div></section></div>
          <section className="statistics-records"><div className="statistics-card-heading"><div><h4>连续未使用或长时间离线记录</h4><p>用于判断设备可用性与是否需要运营跟进</p></div></div><div className="statistics-record-table"><div className="statistics-record-head"><span>发生时间</span><span>记录类型</span><span>持续时长</span><span>最后操作</span><span>状态</span></div><div><span>2026-10-20 22:10</span><b>连续未使用</b><span>4 小时 18 分</span><span>17:52</span><StatusTag>已恢复</StatusTag></div><div><span>2026-10-17 09:36</span><b>长时间离线</b><span>1 小时 12 分</span><span>08:24</span><StatusTag>已恢复</StatusTag></div></div></section>
        </> : <StatisticsEmptyState type="screen" scenario={scenario}/>}
      </>}
    </section>
  </div>;
}

function InactivityRuleDrawer({ rule, communityName, onClose, onSave }) {
  const [form, setForm] = useState(rule);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer inactivity-rule-drawer" role="dialog" aria-modal="true" aria-label="设置连续无活动告警策略"><header><div><h2>设置连续无活动策略</h2><p>房间活动传感器 · {communityName}</p></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body"><div className="form-section"><h3>策略条件</h3><label><span>策略状态</span><select className="select-control form-select-native" value={form.enabled ? "启用" : "停用"} onChange={(event) => update("enabled", event.target.value === "启用")}><option>启用</option><option>停用</option></select></label><label><span>连续无活动时长</span><select className="select-control form-select-native" value={form.thresholdHours} onChange={(event) => update("thresholdHours", Number(event.target.value))}><option value="1">1 小时</option><option value="2">2 小时</option><option value="3">3 小时</option><option value="4">4 小时</option><option value="6">6 小时</option><option value="8">8 小时</option></select></label><div className="form-two-cols"><label><span>监测开始时间</span><input type="time" value={form.startTime} onChange={(event) => update("startTime", event.target.value)}/></label><label><span>监测结束时间</span><input type="time" value={form.endTime} onChange={(event) => update("endTime", event.target.value)}/></label></div></div></div><footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={() => onSave(form)}>保存策略</button></footer></aside></div>;
}

function OfflineRuleDrawer({ rule, communityName, onClose, onSave }) {
  const [form, setForm] = useState(rule);
  const [error, setError] = useState("");
  const update = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setError(""); };
  const submit = () => { const nextError = validateOfflinePolicy(form); setError(nextError); if (!nextError) onSave({ ...form, monitoringPeriod: "全天" }); };
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer inactivity-rule-drawer" role="dialog" aria-modal="true" aria-label="设置设备离线策略"><header><div><h2>设置设备离线策略</h2><p>当前社区 · {communityName}</p></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body"><div className="form-section"><h3 className="admin-field-label">策略条件<AdminTooltip label="查看设备离线策略适用范围" content="适用于当前社区已安装、已绑定且未停用的设备。停用策略不会删除历史告警；缺少可靠上报时间的设备不参与判断。"/></h3><label><span>策略状态</span><select className="select-control form-select-native" value={form.enabled ? "启用" : "停用"} onChange={(event) => update("enabled", event.target.value === "启用")}><option>启用</option><option>停用</option></select></label><div className="form-two-cols"><label><span>连续未上报时长</span><input type="number" min="1" step="1" placeholder="请输入正整数" value={form.thresholdValue} onChange={(event) => update("thresholdValue", event.target.value)}/>{error && <small className="field-error">{error}</small>}</label><label><span>时长单位</span><select className="select-control form-select-native" value={form.thresholdUnit} onChange={(event) => update("thresholdUnit", event.target.value)}><option>分钟</option><option>小时</option></select></label></div><label><span>监测时段</span><input value="全天" disabled/></label></div></div><footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={submit}>保存策略</button></footer></aside></div>;
}

function FamilyRelationshipPanel({ relations, canManage = true, onUnlinkRelation }) {
  const [pendingAction, setPendingAction] = useState(null);
  const activeRelations = relations.filter((item) => item.status === "正常");

  const confirmAction = () => {
    if (pendingAction) onUnlinkRelation(pendingAction.id);
    setPendingAction(null);
  };

  return (
    <div className="family-relationship-page">
      <section className="panel family-panel">
        <div className="panel-title"><div><h3>已绑定子女</h3></div></div>
        <div className="table-scroll"><table className="family-relation-table"><thead><tr><th>姓名</th><th>脱敏手机号</th><th>与老人关系</th><th>绑定时间</th><th>关系状态</th><th>操作</th></tr></thead><tbody>
          {relations.map((item) => <tr key={item.id}><td><div className="relative-name-cell"><span>{item.name.slice(-1)}</span><b>{item.name}</b></div></td><td>{maskPhone(item.phone)}</td><td>{item.relation}</td><td>{item.boundAt}</td><td><StatusTag>{item.status}</StatusTag></td><td>{canManage && item.status === "正常" ? <button className="table-action danger-text" onClick={() => setPendingAction(item)}>解除关系</button> : <span className="muted-action">—</span>}</td></tr>)}
          {!relations.length && <tr><td colSpan="6"><div className="empty-table-state">当前老人尚未绑定子女</div></td></tr>}
        </tbody></table></div>
      </section>

      {pendingAction && <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭确认弹窗" onClick={() => setPendingAction(null)}/><section className="confirm-dialog" role="dialog" aria-modal="true"><span className="confirm-icon danger"><ShieldCheck size={22}/></span><h3>确认解除家庭关系？</h3><p>解除后，{pendingAction.name} 不再能查看该老人的提醒、近况和已授权家庭信息，也不再接收该老人的后续通知。历史留言、通话、影像和操作记录继续保留；老人与其他家人的绑定关系不受影响。如需恢复，需由子女端重新发起申请并由老人确认。</p><div><button className="secondary-button" onClick={() => setPendingAction(null)}>取消</button><button className="danger-button" onClick={confirmAction}>确认解除</button></div></section></div>}
    </div>
  );
}

function ElderlyReminderPanel({ reminders, canManage = true, onCreate, onEdit, onDelete }) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const rows = reminders.filter((reminder) => !reminder.deletedAt);

  const confirmDelete = () => {
    const result = onDelete(deleteTarget.id);
    if (!result?.ok) {
      setDeleteError("删除失败，当前提醒已保留，请重试。");
      return;
    }
    setDeleteTarget(null);
    setDeleteError("");
  };

  return <>
    <section className="panel detail-page-panel elderly-reminder-panel elderly-detail-content">
      <div className="panel-title"><div><h3>提醒事项</h3></div>{canManage && <div className="panel-title-actions"><button className="primary-button" onClick={onCreate}><Plus size={15}/>新建提醒</button></div>}</div>
      <div className="table-scroll"><table className="elderly-reminder-table"><thead><tr><th>提醒名称</th><th>类型</th><th>计划时间</th><th>重复方式</th><th>最后更新</th><th className="sticky-right">操作</th></tr></thead><tbody>{rows.map((reminder) => <tr key={reminder.id}><td><div className="reminder-name-cell"><span><Bell size={16}/></span><div><b>{reminder.title}</b><small>{reminder.type === "用药提醒" ? [reminder.dosage, reminder.usage].filter(Boolean).join(" · ") || reminder.note || "暂无用药说明" : reminder.note || "暂无补充说明"}</small></div></div></td><td><StatusTag>{reminder.type}</StatusTag></td><td><div className="stacked-cell"><b>{reminder.date}</b><small>{reminder.time}</small></div></td><td>{reminder.repeat}</td><td><div className="stacked-cell"><b>{reminder.updatedBy || reminder.createdBy}</b><small>{reminder.updatedAt || reminder.createdAt}</small></div></td><td className="sticky-right">{canManage ? <><button className="table-action" onClick={() => onEdit(reminder)}>编辑</button><button className="table-action danger-text" onClick={() => { setDeleteTarget(reminder); setDeleteError(""); }}>删除</button></> : <span className="muted-action">—</span>}</td></tr>)}{!rows.length && <tr><td colSpan="6"><div className="empty-table-state">当前老人暂无提醒事项</div></td></tr>}</tbody></table></div>
    </section>
    {deleteTarget && <AdminConfirm title={`删除“${deleteTarget.title}”？`} description="删除后该提醒会从当前列表移除，并且不再产生后续提醒。已经发生的执行记录不会被改写。" error={deleteError} confirmLabel={deleteError ? "重试删除" : "确认删除"} icon={<Trash2 size={20}/>} onClose={() => { setDeleteTarget(null); setDeleteError(""); }} onConfirm={confirmDelete}/>}
  </>;
}

function ArchiveSubjectSummary({ name, details }) {
  return <section className="archive-subject-summary" aria-label="档案对象信息">
    <span className="archive-subject-avatar" aria-hidden="true">{name.slice(-1)}</span>
    <div><b>{name}</b><p>{details.filter(Boolean).map((detail, index) => <span key={`${detail}-${index}`}>{detail}</span>)}</p></div>
  </section>;
}

function ElderlyDetailDrawer({ record, tablet, sensors, reminders, familyRelations, inactivityRule, initialTab = "profile", readOnly = false, canEdit = !readOnly, canBind = !readOnly, canManageFamily = !readOnly, canManageReminders = !readOnly, canManageSensors = !readOnly, onClose, onEdit, onManageSpaces, onAddSensor, onViewSensor, onManageTablet, onUnlinkRelation, onCreateReminder, onEditReminder, onDeleteReminder }) {
  const [tab, setTab] = useState(initialTab);
  const emergencyContacts = getEmergencyContacts(record);
  tablet = tablet ? { ...tablet, id: formatDisplayId(tablet.id) } : tablet;
  const boundSensors = sensors.filter((sensor) => sensor.elderlyId === record.id && sensor.installStatus !== "已解绑");
  const mobileAccount = getElderMobileAccount(record);
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭老人档案详情" onClick={onClose}/><aside className="drawer record-detail-drawer elderly-record-detail-drawer" role="dialog" aria-modal="true" aria-label="老人档案详情">
    <header><h2>老人档案详情</h2><button className="icon-button" aria-label="关闭" onClick={onClose}><X size={19}/></button></header>
    <div className="drawer-body"><div className="elderly-detail-page">
    <ArchiveSubjectSummary name={record.name} details={[record.gender, `${record.age} 岁`]}/>
    <div className="elderly-detail-tabs"><button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>档案信息</button><button className={tab === "family" ? "active" : ""} onClick={() => setTab("family")}>家庭关系 <span>{familyRelations.filter((item) => item.status === "正常").length}</span></button><button className={tab === "reminders" ? "active" : ""} onClick={() => setTab("reminders")}>提醒事项 <span>{reminders.filter((reminder) => !reminder.deletedAt).length}</span></button><button className={tab === "spaces" ? "active" : ""} onClick={() => setTab("spaces")}>房间活动传感器 <span>{boundSensors.length}</span></button><button className={tab === "tablet" ? "active" : ""} onClick={() => setTab("tablet")}>平板设备</button><button className={tab === "statistics" ? "active" : ""} onClick={() => setTab("statistics")}>数据统计（暂时不做）</button></div>
    {tab === "profile" && <div className="elderly-detail-grid elderly-detail-content">
      <section className="panel detail-page-panel">
        <div className="panel-title"><div><h3>基础资料</h3></div><span className="result-count">更新于 {record.updatedAt || "—"}</span></div>
        <div className="elderly-detail-section-body"><div className="info-grid elderly-profile-info-grid">
          <div><span>出生日期</span><b>{record.birthday || "待补充"}</b></div><div><span>联系电话</span><b>{record.phone || "待补充"}</b></div>
          <div className="full"><span>套餐类型</span><StatusTag>{getElderlyPackageLabel(record.packageType)}</StatusTag></div>
          <div className="full"><span>居住地址</span><b><ElderlyAddress record={record}/></b></div>
          <div className="full"><span>运营标签</span><div className="profile-tags">{record.tags?.length ? record.tags.map((tag) => <span key={tag}>{tag}</span>) : <b>暂无标签</b>}</div></div>
        </div></div>
      </section>
      <div className="elderly-detail-side">
        <section className="panel detail-page-panel elderly-contact-panel"><div className="panel-title"><div><h3>紧急联系人</h3></div></div><div className="elderly-detail-section-body emergency-contact-view-list">{emergencyContacts.map((contact) => <div className="relation-card" key={contact.id}><div><HeartHandshake size={18}/><span><b>{contact.name || "待补充"}</b><small>{contact.relation || "关系待补充"} · {contact.phone || "电话待补充"}</small></span></div></div>)}</div></section>
        <section className="panel detail-page-panel"><div className="panel-title"><div><h3>移动端注册信息</h3></div></div><div className="elderly-detail-section-body"><div className="info-grid"><div><span>注册状态</span><StatusTag>{mobileAccount ? "已注册" : "未获取"}</StatusTag></div><div><span>注册手机号</span><b>{mobileAccount?.phone || "未获取"}</b></div><div><span>注册时间</span><b>{mobileAccount?.registeredAt || "未获取"}</b></div><div><span>最近登录</span><b>{mobileAccount?.lastLoginAt || "未获取"}</b></div></div></div></section>
      </div>
    </div>}
    {tab === "family" && <FamilyRelationshipPanel relations={familyRelations} canManage={canManageFamily} onUnlinkRelation={onUnlinkRelation}/>}
    {tab === "reminders" && <ElderlyReminderPanel reminders={reminders} canManage={canManageReminders} onCreate={onCreateReminder} onEdit={onEditReminder} onDelete={onDeleteReminder}/>}
    {tab === "spaces" && <section className="panel sensor-relation-panel elderly-detail-content"><div className="panel-title"><div><h3>房间与活动传感器</h3></div>{canManageSensors && <div className="panel-title-actions"><button className="secondary-button" onClick={onManageSpaces}>管理房间</button><button className="primary-button" onClick={onAddSensor}><Plus size={15}/>添加传感器</button></div>}</div><div className="table-scroll"><table className="elderly-sensor-table"><thead><tr><th>设备名称</th><th>安装房间</th><th>设备型号 / SN</th><th>在线状态</th><th>最近上报</th><th>操作</th></tr></thead><tbody>{boundSensors.map((sensor) => <tr key={sensor.id}><td><b>{sensor.name}</b></td><td>{sensor.room}</td><td><div className="stacked-cell"><b>{sensor.model}</b><small>{sensor.sn}</small></div></td><td><StatusTag>{sensor.onlineStatus}</StatusTag></td><td>{sensor.lastReport}</td><td><button className="table-action" onClick={() => onViewSensor(sensor)}>详情</button></td></tr>)}{!boundSensors.length && <tr><td colSpan="6"><div className="empty-table-state">当前老人尚未绑定房间活动传感器</div></td></tr>}</tbody></table></div></section>}
    {tab === "tablet" && <section className="panel tablet-detail-page elderly-detail-content">
      <div className="panel-title"><div><h3>平板设备</h3></div>{tablet && canBind && <button className="primary-button" onClick={onManageTablet}>管理绑定</button>}</div>
      <div className="elderly-detail-section-body">
        {tablet ? <>
          <div className="tablet-profile-card"><span><MonitorSmartphone size={22}/></span><div><b>{tablet.model}</b><small>{tablet.id} · {tablet.sn}</small></div><TabletOnlineStatusTag>{tablet.onlineStatus}</TabletOnlineStatusTag></div>
          <div className="info-grid tablet-profile-info-grid">
            <div><span>设备编号</span><b>{tablet.id}</b></div><div><span>设备 SN</span><b>{tablet.sn}</b></div>
            <div><span>当前版本</span><b>{tablet.currentVersion}</b></div><div><span>版本状态</span><StatusTag>{tablet.versionStatus}</StatusTag></div>
            <div><span>绑定状态</span><StatusTag>已绑定</StatusTag></div><div><span>在线状态</span><TabletOnlineStatusTag>{tablet.onlineStatus}</TabletOnlineStatusTag></div>
            <div><span>绑定时间</span><b>{tablet.boundAt || "—"}</b></div><div><span>最近在线</span><b>{tablet.lastOnline || "—"}</b></div>
          </div>
        </> : <div className="space-empty-state"><MonitorSmartphone size={28}/><h4>等待平板提交资料</h4><p>平板联网上报 SN 并提交老人资料后，系统将自动建立绑定关系。</p></div>}
      </div>
    </section>}
    {tab === "statistics" && <ElderlyDataStatisticsPanel record={record} sensors={boundSensors}/>}
    </div></div>
    <footer><button className="secondary-button" onClick={onClose}>关闭</button>{canEdit && <button className="primary-button" onClick={onEdit}>编辑档案</button>}</footer>
  </aside></div>;
}

function SpaceManagementDrawer({ record, onClose, onSave }) {
  const [rooms, setRooms] = useState(record.rooms || []);
  const [roomName, setRoomName] = useState("");
  const [error, setError] = useState("");
  const addRoom = () => {
    const nextRoom = roomName.trim();
    if (!nextRoom) return setError("请输入空间名称");
    if (rooms.includes(nextRoom)) return setError("该空间已存在");
    setRooms((items) => [...items, nextRoom]);
    setRoomName("");
    setError("");
  };
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer space-drawer" role="dialog" aria-modal="true" aria-label="定义家庭空间"><header><div><h2>定义家庭空间</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body"><div className="form-section"><h3>添加空间</h3><div className="space-add-row"><input value={roomName} onChange={(event) => setRoomName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addRoom()} placeholder="例如：客厅、卧室、厨房"/><button className="primary-button" onClick={addRoom}><Plus size={15}/>添加</button></div>{error && <small className="field-error space-error">{error}</small>}<h3>已定义空间</h3>{rooms.length ? <div className="defined-space-list">{rooms.map((room) => <div key={room}><span><Home size={17}/></span><b>{room}</b><StatusTag>已定义</StatusTag></div>)}</div> : <div className="space-empty-mini">暂未定义空间</div>}</div><div className="form-tip"><ShieldCheck size={18}/><div><b>空间与设备关系</b><p>保存空间后即可绑定对应房间的活动传感器。</p></div></div></div><footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={() => onSave(rooms)}>保存空间</button></footer></aside></div>;
}

function normalizeSingaporeUnitNumber(value = "") {
  const trimmedValue = value.trim();
  return trimmedValue && !trimmedValue.startsWith("#") ? `#${trimmedValue}` : trimmedValue;
}

function parseSingaporeAddress(record) {
  const rawAddress = record?.address === "待补充" ? "" : record?.address || "";
  const postalCode = record?.postalCode || rawAddress.match(/(?:Singapore|新加坡)\s*(\d{6})\s*$/i)?.[1] || "";
  const addressWithoutCountry = rawAddress
    .replace(/,?\s*(?:Singapore|新加坡)(?:\s*\d{6})?\s*$/i, "")
    .trim();
  const unitMatch = addressWithoutCountry.match(/\s+(#\d{1,3}-[A-Za-z0-9]+)(?:\s+(.+))?$/);
  const unitNumber = normalizeSingaporeUnitNumber(record?.unitNumber || unitMatch?.[1] || "");
  const streetAddress = record?.streetAddress || (unitMatch
    ? addressWithoutCountry.slice(0, unitMatch.index).trim()
    : addressWithoutCountry);
  const buildingName = record?.buildingName || unitMatch?.[2]?.trim() || "";

  return { streetAddress, unitNumber, buildingName, postalCode };
}

function getSingaporeAddressLines(record) {
  const { streetAddress, unitNumber, buildingName, postalCode } = parseSingaporeAddress(record);
  if (!streetAddress) return [];
  const countryAndPostalCode = /^\d{6}$/.test(postalCode) ? `Singapore ${postalCode}` : "";
  return [
    streetAddress,
    [unitNumber, buildingName].filter(Boolean).join(" "),
    countryAndPostalCode,
  ].filter(Boolean);
}

function formatSingaporeAddressText(record) {
  return getSingaporeAddressLines(record).join(" ");
}

function buildSingaporeAddress({ streetAddress, unitNumber, buildingName, postalCode }) {
  const localAddress = [streetAddress.trim(), normalizeSingaporeUnitNumber(unitNumber), buildingName.trim()].filter(Boolean).join(" ");
  return `${localAddress}, Singapore ${postalCode.trim()}`;
}

function ElderlyAddress({ record, fallback = "待补充" }) {
  const lines = getSingaporeAddressLines(record);
  if (!lines.length) return <span className="muted-value">{fallback}</span>;
  return <span className="elderly-address-lines">{lines.map((line) => <span key={line}>{line}</span>)}</span>;
}

function ElderlyDrawer({ mode: initialMode, record, projects, tablet, onManageTablet, onClose, onSave }) {
  const [mode, setMode] = useState(initialMode);
  const [errors, setErrors] = useState({});
  const [tagDraft, setTagDraft] = useState("");
  const tagInputRef = useRef(null);
  const scopedProject = projects.find((project) => project.name === record?.project) || projects[0];
  const singaporeAddress = parseSingaporeAddress(record);
  const [form, setForm] = useState({
    name: record?.name || "",
    gender: record?.gender || "女",
    birthday: record?.birthday || "",
    phone: record?.phone || "",
    packageType: selectableElderlyPackages.some((item) => item.value === record?.packageType) ? record.packageType : "",
    project: record?.project || scopedProject?.name || "",
    community: record?.community || scopedProject?.name || "",
    streetAddress: singaporeAddress.streetAddress,
    unitNumber: singaporeAddress.unitNumber,
    buildingName: singaporeAddress.buildingName,
    postalCode: singaporeAddress.postalCode,
    tags: [...(record?.tags || [])],
    emergencyContacts: getEmergencyContacts(record).length
      ? getEmergencyContacts(record)
      : [{ id: "contact-1", name: "", relation: "", phone: "" }],
  });

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateEmergencyContact = (id, field, value) => setForm((current) => ({
    ...current,
    emergencyContacts: current.emergencyContacts.map((contact) => contact.id === id ? { ...contact, [field]: value } : contact),
  }));
  const addEmergencyContact = () => setForm((current) => ({
    ...current,
    emergencyContacts: [
      ...current.emergencyContacts,
      { id: `contact-${Date.now()}`, name: "", relation: "", phone: "" },
    ],
  }));
  const removeEmergencyContact = (id) => setForm((current) => ({
    ...current,
    emergencyContacts: current.emergencyContacts.filter((contact) => contact.id !== id),
  }));
  const addTags = (value = tagDraft) => {
    const nextTags = value.split(/[、,，]/).map((item) => item.trim()).filter(Boolean);
    if (!nextTags.length) return;
    setForm((current) => ({ ...current, tags: [...new Set([...current.tags, ...nextTags])] }));
    setTagDraft("");
  };
  const removeTag = (tag) => setForm((current) => ({
    ...current,
    tags: current.tags.filter((item) => item !== tag),
  }));
  const handleSave = () => {
    const requiredFields = {
      name: "请输入老人姓名",
      phone: "请输入联系电话",
      packageType: "请选择套餐类型",
      streetAddress: "请输入街道地址",
      postalCode: "请输入 6 位新加坡邮政编码",
    };
    const nextErrors = Object.fromEntries(Object.entries(requiredFields).filter(([field]) => !form[field].trim()));
    if (form.postalCode.trim() && !/^\d{6}$/.test(form.postalCode.trim())) nextErrors.postalCode = "请输入 6 位新加坡邮政编码";
    if (form.unitNumber.trim() && !/^#?\d{1,3}-[A-Za-z0-9]+$/.test(form.unitNumber.trim())) nextErrors.unitNumber = "请按 #楼层-单元 格式填写，例如 #08-31";
    const emergencyContactErrors = form.emergencyContacts.map((contact) => ({
      name: contact.name.trim() ? "" : "请输入联系人姓名",
      phone: contact.phone.trim() ? "" : "请输入紧急联系电话",
    }));
    if (!form.emergencyContacts.length) nextErrors.emergencyContacts = "请至少添加一位紧急联系人";
    if (emergencyContactErrors.some((contact) => contact.name || contact.phone)) nextErrors.emergencyContactItems = emergencyContactErrors;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const birthdayYear = Number(form.birthday.slice(0, 4));
    const unitNumber = normalizeSingaporeUnitNumber(form.unitNumber);
    const postalCode = form.postalCode.trim();
    const buildingName = form.buildingName.trim();
    const address = buildSingaporeAddress({ streetAddress: form.streetAddress, unitNumber, buildingName, postalCode });
    const pendingTags = tagDraft.split(/[、,，]/).map((item) => item.trim()).filter(Boolean);
    const emergencyContacts = form.emergencyContacts.map((contact) => ({
      ...contact,
      name: contact.name.trim(),
      relation: contact.relation.trim(),
      phone: contact.phone.trim(),
    }));
    onSave({
      ...record,
      name: form.name.trim(),
      gender: form.gender,
      birthday: form.birthday,
      age: birthdayYear ? 2026 - birthdayYear : record?.age || 0,
      phone: form.phone.trim(),
      packageType: form.packageType,
      project: form.project,
      community: form.community.trim(),
      country: "Singapore",
      streetAddress: form.streetAddress.trim(),
      unitNumber,
      buildingName,
      postalCode,
      address,
      rooms: record?.rooms || [],
      tags: [...new Set([...form.tags, ...pendingTags])],
      emergencyContacts,
      emergency: emergencyContacts[0],
    });
  };

  if (mode === "view") {
    const emergencyContacts = getEmergencyContacts(record);
    return (
      <div className="drawer-layer" role="presentation">
        <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
        <aside className="drawer record-detail-drawer elderly-record-detail-drawer" role="dialog" aria-modal="true" aria-label="老人档案详情">
          <header><h2>老人档案详情</h2><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
          <div className="drawer-body">
            <ArchiveSubjectSummary name={record.name} details={[record.gender, `${record.age} 岁`]}/>
            <section className="detail-section"><h3>基础资料</h3><div className="info-grid"><div><span>出生日期</span><b>{record.birthday}</b></div><div><span>联系电话</span><b>{record.phone || "待补充"}</b></div><div><span>所属社区</span><b>{record.community}</b></div><div className="full"><span>居住地址</span><b><ElderlyAddress record={record}/></b></div></div></section>
            <section className="detail-section">
              <div className="detail-section-title"><h3>老人平板绑定</h3>{tablet && <button className="text-button" onClick={onManageTablet}>查看或解绑</button>}</div>
              <div className="relation-card">
                <div><MonitorSmartphone size={18}/><span><b>{tablet ? `${tablet.model} · ${formatDisplayId(tablet.id)}` : "等待平板提交资料"}</b><small>{tablet ? `设备 SN ${tablet.sn} · 绑定于 ${tablet.boundAt}` : "平板提交老人资料后自动建立绑定关系"}</small></span></div>
                <StatusTag>{tablet ? "已绑定" : "待绑定"}</StatusTag>
              </div>
            </section>
            <section className="detail-section"><h3>房间活动传感器</h3><div className="relation-card"><div><Home size={18}/><span><b>{record.rooms?.length ? `${record.rooms.length} 个已定义空间` : "尚未定义家庭空间"}</b><small>{record.rooms?.join("、") || "请先在老人详情页定义空间，再绑定活动传感器"}</small></span></div><StatusTag>{record.device || "未安装"}</StatusTag></div></section>
            <section className="detail-section"><div className="detail-section-title"><h3>紧急联系人与家庭关系</h3><span className="relation-count">共 {emergencyContacts.length} 位联系人</span></div><div className="emergency-contact-view-list">{emergencyContacts.map((contact) => <div className="relation-card" key={contact.id}><div><HeartHandshake size={18}/><span><b>{contact.name || "待补充紧急联系人"}</b><small>{contact.relation || "关系待补充"} · {contact.phone || "电话待补充"}</small></span></div></div>)}</div></section>
          </div>
          <footer><button className="secondary-button" onClick={onClose}>关闭</button><button className="primary-button" onClick={() => setMode("edit")}>编辑档案</button></footer>
        </aside>
      </div>
    );
  }

  return (
    <div className="drawer-layer" role="presentation">
      <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
      <aside className="drawer elderly-drawer" role="dialog" aria-modal="true" aria-label={mode === "create" ? "新增老人" : "编辑老人档案"}>
        <header><h2>{mode === "create" ? "新增老人" : "编辑老人档案"}</h2><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
        <div className="drawer-body">
          {mode === "edit" && record && (
            <ArchiveSubjectSummary name={record.name} details={[record.gender, `${record.age} 岁`]}/>
          )}
          <div className="form-section elderly-form">
            <h3>基础信息</h3>
            <div className="form-row">
              <label><span>老人姓名 *</span><input value={form.name} onChange={(event) => updateForm("name", event.target.value)} placeholder="请输入老人姓名"/>{errors.name && <small className="field-error">{errors.name}</small>}</label>
              <label><span>性别 *</span><select className="select-control form-select-native" value={form.gender} onChange={(event) => updateForm("gender", event.target.value)}><option>女</option><option>男</option></select></label>
            </div>
            <div className="form-row">
              <label><span>出生日期</span><input type="date" value={form.birthday} onChange={(event) => updateForm("birthday", event.target.value)}/></label>
              <label><span>联系电话 *</span><input value={form.phone} onChange={(event) => updateForm("phone", event.target.value)} placeholder="+65"/>{errors.phone && <small className="field-error">{errors.phone}</small>}</label>
            </div>
            <label><span>套餐类型 *</span><select className="select-control form-select-native" value={form.packageType} onChange={(event) => updateForm("packageType", event.target.value)}><option value="">请选择套餐类型</option>{selectableElderlyPackages.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>{record?.packageType === "unconfigured" && !form.packageType && <small className="field-help">历史套餐为未配置，请选择正式套餐后保存。</small>}{errors.packageType && <small className="field-error">{errors.packageType}</small>}</label>
            <h3>居住地址</h3>
            <div className="form-row">
              <label><span>国家 / 地区</span><input className="readonly-input" value="Singapore" readOnly/></label>
              <label><span>邮政编码 *</span><input inputMode="numeric" maxLength="6" value={form.postalCode} onChange={(event) => updateForm("postalCode", event.target.value.replace(/\D/g, ""))} placeholder="请输入 6 位邮政编码"/>{errors.postalCode && <small className="field-error">{errors.postalCode}</small>}</label>
            </div>
            <label><span>楼栋 / 街道地址 *</span><input value={form.streetAddress} onChange={(event) => updateForm("streetAddress", event.target.value)} placeholder="请输入楼栋或街道地址"/>{errors.streetAddress && <small className="field-error">{errors.streetAddress}</small>}</label>
            <label><span>单元号（选填）</span><input value={form.unitNumber} onChange={(event) => updateForm("unitNumber", event.target.value)} placeholder="例如：#08-31"/><small className="field-help">组屋或公寓请按 #楼层-单元 填写，省略 # 时保存后自动补齐。</small>{errors.unitNumber && <small className="field-error">{errors.unitNumber}</small>}</label>
            <label><span>楼栋名称（选填）</span><input value={form.buildingName} onChange={(event) => updateForm("buildingName", event.target.value)} placeholder="例如：City Square Residences"/></label>
            <h3>运营标签</h3>
            <div className="tag-editor-field">
              <span className="tag-editor-label">基础标签（选填）</span>
              <div className="tag-input-control" onClick={() => tagInputRef.current?.focus()}>
                {form.tags.map((tag) => <span className="tag-editor-chip" key={tag}>{tag}<button type="button" aria-label={`删除标签 ${tag}`} onClick={(event) => { event.stopPropagation(); removeTag(tag); }}><X size={12}/></button></span>)}
                <input ref={tagInputRef} aria-label="输入运营标签" value={tagDraft} onChange={(event) => setTagDraft(event.target.value)} onKeyDown={(event) => { if (["Enter", ",", "，", "、"].includes(event.key)) { event.preventDefault(); addTags(); } else if (event.key === "Backspace" && !tagDraft && form.tags.length) { removeTag(form.tags.at(-1)); } }} placeholder={form.tags.length ? "" : "输入标签，按 Enter 添加"}/>
              </div>
            </div>
            <div className="emergency-section-heading">
              <div><h3>紧急联系人</h3></div>
              <button type="button" className="secondary-button" onClick={addEmergencyContact}><Plus size={15}/>添加联系人</button>
            </div>
            {errors.emergencyContacts && <small className="field-error emergency-section-error">{errors.emergencyContacts}</small>}
            <div className="emergency-contact-editor-list">
              {form.emergencyContacts.map((contact, index) => (
                <section className="emergency-contact-editor" key={contact.id}>
                  <div className="emergency-contact-editor-head">
                    <div><b>联系人 {index + 1}</b></div>
                    <div>
                      <button type="button" className="danger-text-button" disabled={form.emergencyContacts.length === 1} onClick={() => removeEmergencyContact(contact.id)}>删除</button>
                    </div>
                  </div>
                  <div className="form-row">
                    <label><span>联系人姓名 *</span><input value={contact.name} onChange={(event) => updateEmergencyContact(contact.id, "name", event.target.value)} placeholder="请输入姓名"/>{errors.emergencyContactItems?.[index]?.name && <small className="field-error">{errors.emergencyContactItems[index].name}</small>}</label>
                    <label><span>与老人关系</span><input value={contact.relation} onChange={(event) => updateEmergencyContact(contact.id, "relation", event.target.value)} placeholder="例如：女儿"/></label>
                  </div>
                  <label><span>紧急联系电话 *</span><input value={contact.phone} onChange={(event) => updateEmergencyContact(contact.id, "phone", event.target.value)} placeholder="+65"/>{errors.emergencyContactItems?.[index]?.phone && <small className="field-error">{errors.emergencyContactItems[index].phone}</small>}</label>
                </section>
              ))}
            </div>
          </div>
        </div>
        <footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={handleSave}>{mode === "create" ? "保存档案" : "保存修改"}</button></footer>
      </aside>
    </div>
  );
}

function TabletBindingModal({ record, devices, onClose, onUnbind }) {
  const currentTablet = devices.find((device) => device.boundElderlyId === record.id);
  const [confirmUnbind, setConfirmUnbind] = useState(false);
  const [unbindError, setUnbindError] = useState("");
  const submitUnbind = () => {
    const result = onUnbind(currentTablet.id);
    if (result?.ok === false) setUnbindError(result.message);
  };

  return (
    <div className="modal-layer tablet-modal-layer">
      <button className="modal-backdrop" aria-label="关闭" onClick={onClose}/>
      <div className="tablet-binding-dialog" role="dialog" aria-modal="true">
        <header><div><h3>平板绑定详情</h3></div><button className="icon-button" onClick={onClose}><X size={18}/></button></header>
        <div className="tablet-dialog-body">
          {currentTablet && (
            <>
            <div className="current-binding-card">
              <div><MonitorSmartphone size={20}/><span><b>{currentTablet.model}</b><small>{formatDisplayId(currentTablet.id)} · {currentTablet.sn} · 最近登录 {currentTablet.lastOnline}</small></span></div>
              <StatusTag>已绑定</StatusTag>
            </div>
            <div className="binding-audit-grid"><div><span>设备 SN</span><b className="mono">{currentTablet.sn}</b></div><div><span>绑定时间</span><b>{currentTablet.boundAt}</b></div></div>
            </>
          )}
          {confirmUnbind && <div className="unbind-warning"><b>确认解除当前平板？</b><p>解除后，该平板将退出当前老人首页，并不再展示该老人的子女、联系人、留言、提醒和其他个人内容。老人档案、子女账号与老人关系、历史记录及其他设备不受影响。</p>{unbindError && <div className="unbind-error" role="alert">{unbindError}原绑定关系已保留，请重试。</div>}</div>}
        </div>
        <footer>
          {!confirmUnbind && <button className="danger-outline-button" onClick={() => setConfirmUnbind(true)}>解除绑定</button>}
          {confirmUnbind ? <><button className="secondary-button" onClick={() => { setConfirmUnbind(false); setUnbindError(""); }}>取消</button><button className="danger-button" onClick={submitUnbind}>{unbindError ? "重试解除" : "确认解除"}</button></>
            : <button className="secondary-button" onClick={onClose}>关闭</button>}
        </footer>
      </div>
    </div>
  );
}

function ProjectDrawer({ project, adminMember, allMembers, onClose, onSave }) {
  const isEditing = Boolean(project);
  const [form, setForm] = useState({
    name: project?.name || "",
    country: project?.country || "新加坡",
    address: project?.address || "",
    contact: project?.contact || "",
    phone: project?.phone || "",
    adminUsername: adminMember?.username || "",
    adminName: adminMember?.name || "",
    adminPhone: adminMember?.phone || "+65 ",
    adminEmail: adminMember?.email || "",
  });
  const [errors, setErrors] = useState({});
  const [addressSelection, setAddressSelection] = useState(() => project?.placeId ? { placeId: project.placeId } : project?.mockAddressId ? { mockAddressId: project.mockAddressId } : null);
  const [addressPickerOpen, setAddressPickerOpen] = useState(false);
  const addressPickerVisited = useRef(false);
  const closeAddressPicker = useCallback(() => setAddressPickerOpen(false), []);
  const update = (field, value) => {
    if ((field === "country" || field === "address") && value !== form[field]) setAddressSelection(null);
    setForm((current) => ({ ...current, [field]: value }));
  };
  const chooseAddress = ({ address, country, ...selection }) => {
    setForm((current) => ({ ...current, address, country }));
    setAddressSelection(selection);
    setErrors((current) => ({ ...current, address: "", country: "" }));
    closeAddressPicker();
  };
  const save = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "请输入社区名称";
    if (!form.country.trim()) nextErrors.country = "请输入国家/地区";
    if (!form.address.trim()) nextErrors.address = "请输入项目详细地址";
    if (!isEditing) {
      if (!form.adminUsername.trim()) nextErrors.adminUsername = "请输入账号名";
      else if (allMembers.some((member) => member.id !== adminMember?.id && member.username.toLowerCase() === form.adminUsername.trim().toLowerCase())) nextErrors.adminUsername = "该账号名已存在，请更换";
      if (!form.adminName.trim()) nextErrors.adminName = "请输入姓名";
      if (!/^\+65\s?\d{8}$/.test(form.adminPhone.trim())) nextErrors.adminPhone = "请输入 +65 开头的 8 位手机号";
      if (form.adminEmail.trim() && !/^\S+@\S+\.\S+$/.test(form.adminEmail.trim())) nextErrors.adminEmail = "请输入正确的邮箱地址";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const { adminUsername, adminName, adminPhone, adminEmail, ...projectForm } = form;
    const nextProject = Object.fromEntries(Object.entries({ ...project, ...projectForm }).filter(([key]) => !["weatherLocation", "placeId", "mockAddressId"].includes(key)).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value]));
    if (addressSelection?.placeId) nextProject.placeId = addressSelection.placeId;
    else if (addressSelection?.mockAddressId) nextProject.mockAddressId = addressSelection.mockAddressId;
    const nextAdminMember = isEditing ? adminMember : { ...adminMember, username: adminUsername.trim(), name: adminName.trim(), phone: adminPhone.trim(), email: adminEmail.trim(), status: adminMember?.status || "已启用" };
    onSave(nextProject, nextAdminMember);
  };
  if (addressPickerOpen) return <ProjectAddressPicker selection={addressSelection} address={form.address} country={form.country} onSelect={chooseAddress} onClose={closeAddressPicker}/>;
  return (
    <div className="drawer-layer">
      <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
      <aside className="drawer project-drawer" role="dialog" aria-modal="true">
        <header><h2>{project ? "编辑项目" : "新增项目"}</h2><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
        <div className="drawer-body"><div className="form-section">
          <h3>项目信息</h3>
          <label><span>社区名称 *</span><input value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="请输入社区名称"/>{errors.name && <small className="field-error">{errors.name}</small>}</label>
          <h3>项目位置</h3>
          <label><span>国家/地区 *</span><input value={form.country} onChange={(event) => update("country", event.target.value)} placeholder="例如：新加坡"/>{errors.country && <small className="field-error">{errors.country}</small>}</label>
          <div className="project-address-field">
            <span id="project-address-label">详细地址 *</span>
            <button className="project-address-trigger" type="button" aria-haspopup="dialog" aria-labelledby="project-address-label project-address-value" autoFocus={addressPickerVisited.current} onClick={() => { addressPickerVisited.current = true; setAddressPickerOpen(true); }}>
              <span id="project-address-value" className={form.address ? "" : "project-address-placeholder"}>{form.address || "在地图上选择地址"}</span><MapPin size={17} aria-hidden="true"/>
            </button>
            {errors.address && <small className="field-error">{errors.address}</small>}
          </div>
          <h3>联系信息</h3>
          <div className="form-row"><label><span>项目联系人</span><input value={form.contact} onChange={(event) => update("contact", event.target.value)} placeholder="请输入联系人"/></label><label><span>联系电话</span><input value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="+65"/></label></div>
          {!isEditing && <>
            <h3>项目管理员账号</h3>
            <div className="form-row"><label><span>账号名 *</span><input value={form.adminUsername} onChange={(event) => update("adminUsername", event.target.value)} placeholder="请输入登录账号"/>{errors.adminUsername && <small className="field-error">{errors.adminUsername}</small>}</label><label><span>姓名 *</span><input value={form.adminName} onChange={(event) => update("adminName", event.target.value)} placeholder="请输入姓名"/>{errors.adminName && <small className="field-error">{errors.adminName}</small>}</label></div>
            <div className="form-row"><label><span>手机号 *</span><input value={form.adminPhone} onChange={(event) => update("adminPhone", event.target.value)} placeholder="+65 9123 4567"/>{errors.adminPhone && <small className="field-error">{errors.adminPhone}</small>}</label><label><span>邮箱（选填）</span><input value={form.adminEmail} onChange={(event) => update("adminEmail", event.target.value)} placeholder="name@example.com"/>{errors.adminEmail && <small className="field-error">{errors.adminEmail}</small>}</label></div>
          </>}
        </div></div>
        <footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={save}>保存项目</button></footer>
      </aside>
    </div>
  );
}

function ProjectPage({ projects, members, roles, onSave, onToggle, onSaveMember, onToggleMember }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(undefined);
  const [memberProjectId, setMemberProjectId] = useState("");
  const [toggleTarget, setToggleTarget] = useState(null);
  const filtered = projects.filter((project) => `${project.name}${project.contact}`.toLowerCase().includes(query.trim().toLowerCase()));
  const memberProject = projects.find((project) => project.id === memberProjectId);
  return (
    <>
      <div className="page-heading"><div><h1>项目与社区</h1><p>统一维护老人档案归属、项目位置和社区服务关系</p></div><button className="primary-button" onClick={() => setEditing(null)}><Plus size={16}/>新增项目</button></div>
      <section className="panel management-panel project-management">
        <div className="filters"><label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="社区名称或联系人"/></div></label></div>
        <div className="table-scroll"><table className="project-table"><thead><tr><th>社区名称</th><th>项目位置</th><th>联系人</th><th>状态</th><th className="sticky-right">操作</th></tr></thead><tbody>
          {filtered.map((project) => <tr key={project.id}><td><div className="project-name-cell"><span><Building2 size={17}/></span><div><b>{project.name}</b></div></div></td><td><div className="stacked-cell"><b>{project.address || "地址待补充"}</b><small>{project.country || "国家/地区待补充"}</small></div></td><td><div className="stacked-cell"><b>{project.contact || "待补充"}</b><small>{project.phone || "电话待补充"}</small></div></td><td><StatusTag>{project.status}</StatusTag></td><td className="sticky-right project-actions"><button className="table-action" onClick={() => setMemberProjectId(project.id)}>成员管理</button><button className="table-action" onClick={() => setEditing(project)}>编辑</button><button className={`table-action ${project.status === "启用" ? "danger-text" : ""}`} onClick={() => setToggleTarget(project)}>{project.status === "启用" ? "停用" : "启用"}</button></td></tr>)}
        </tbody></table></div>
        <div className="pagination"><span>当前展示 {filtered.length} 条数据</span></div>
      </section>
      {editing !== undefined && <ProjectDrawer project={editing} adminMember={members.find((member) => member.projectId === editing?.id && roles.find((role) => role.id === member.roleId)?.isAdmin)} allMembers={members} onClose={() => setEditing(undefined)} onSave={(project, adminMember) => { onSave(project, adminMember); setEditing(undefined); }}/>}
      {memberProject && <CommunityMembersPage currentProject={memberProject} projects={projects} roles={roles} users={members} onClose={() => setMemberProjectId("")} onSave={onSaveMember} onToggle={onToggleMember}/>}
      {toggleTarget && <AdminConfirm
        title={`确认${toggleTarget.status === "启用" ? "停用" : "启用"}「${toggleTarget.name}」？`}
        description={toggleTarget.status === "启用" ? "停用后该社区运营入口不可用，相关社区后台用户不能继续进入该社区。" : "启用后将恢复该社区的运营入口及相关后台账号访问。"}
        impacts={toggleTarget.status === "启用" ? ["老人档案、设备绑定和历史业务记录保留，不做删除。", "后续可通过重新启用恢复运营入口。"] : []}
        danger={toggleTarget.status === "启用"}
        confirmLabel={`确认${toggleTarget.status === "启用" ? "停用" : "启用"}`}
        loadingLabel={`${toggleTarget.status === "启用" ? "停用" : "启用"}中…`}
        onClose={() => setToggleTarget(null)}
        onConfirm={async () => { await onToggle(toggleTarget.id); setToggleTarget(null); }}
      />}
    </>
  );
}

const recommendationScheduleOverrideStorageKey = "u2g-right-recommendation-schedule-overrides-v1";
const recommendationCalendarReminderSources = new Set(["社区公告", "生活资讯", "警惕事项"]);
const excludedRecommendationScheduleIds = new Set([
  "AUTO-RP-EVENT-CALL",
  "AUTO-RP-EVENT-ACTIVITY-START",
  "AUTO-RP-EVENT-MESSAGE",
  "AUTO-RP-EVENT-SCHEDULE",
  "AUTO-RP-EVENT-ALBUM",
]);

function sanitizeRecommendationScheduleOverrides(overrides) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) return {};
  return Object.fromEntries(Object.entries(overrides).map(([key, configs]) => [key, Array.isArray(configs) ? configs.filter((config) => !excludedRecommendationScheduleIds.has(config?.itemId)) : configs]));
}
const initialReminderPolicies = [
  { id: "RP-CONTENT-ANNOUNCEMENT", group: "内容发布提醒", source: "社区公告", trigger: "公告发布成功且开启推荐同步后，进入当前社区的内容推荐池。", stop: "公告下架、过期、不可打开或关联推荐超过有效期后退出。", terminals: ["老人中控屏"], priority: "中", lastTriggeredAt: "2026-08-21 09:20", icon: "公告", enabled: true },
  { id: "RP-CONTENT-LIFE", group: "内容发布提醒", source: "生活资讯", trigger: "资讯发布成功且开启推荐同步后，进入当前社区的内容推荐池。", stop: "资讯下架、过期、不可打开或关联推荐超过有效期后退出。", terminals: ["老人中控屏"], priority: "低", lastTriggeredAt: "2026-08-20 16:45", icon: "资讯", enabled: true },
  { id: "RP-CONTENT-ALERT", group: "内容发布提醒", source: "警惕事项", trigger: "事项发布成功且开启推荐同步后，进入当前社区的内容推荐池。", stop: "事项下架、过期、不可打开或关联推荐超过有效期后退出。", terminals: ["老人中控屏"], priority: "高", lastTriggeredAt: "2026-08-21 08:35", icon: "警示", enabled: true },
  { id: "RP-CONTENT-ACTIVITY", group: "内容发布提醒", source: "社区活动推广", trigger: "活动发布成功且开启推荐同步后，进入当前社区的内容推荐池。", stop: "活动结束、取消、下架、超过有效期或不再属于老人当前社区后退出。", terminals: ["老人中控屏"], priority: "低", lastTriggeredAt: "", icon: "活动", enabled: false, integrationStatus: "待接入" },
  { id: "RP-EVENT-CALL", group: "事件触发提醒", source: "新来电", trigger: "语音或视频通话结束且未成功接通时，立即生成未接来电内容。", stop: "对应未接来电记录全部查看后退出；接通、主动拒绝或取消呼叫不生成。", terminals: ["老人中控屏"], priority: "中", lastTriggeredAt: "2026-08-21 10:02", icon: "来电", enabled: true },
  { id: "RP-EVENT-ACTIVITY-START", group: "事件触发提醒", source: "活动开始提醒", trigger: "有效报名活动进入开始前 30 分钟提醒点时，生成一次行前提醒。", stop: "老人查看、活动取消、老人取消参加或活动结束后退出。", terminals: ["老人中控屏"], priority: "中", lastTriggeredAt: "2026-08-21 09:55", icon: "活动前", enabled: true },
  { id: "RP-EVENT-MESSAGE", group: "事件触发提醒", source: "未读留言", trigger: "收到尚未查看的文字留言或尚未听取的语音留言时生成。", stop: "当前老人的新留言全部查看或听取后退出。", terminals: ["老人中控屏"], priority: "中", lastTriggeredAt: "2026-08-21 09:48", icon: "留言", enabled: true },
  { id: "RP-EVENT-SCHEDULE", group: "事件触发提醒", source: "到期日程", trigger: "待完成的用药或日常事项进入开始前 30 分钟时生成，到点后转为强提醒。", stop: "老人明确确认完成后退出；超时或跨日仍未完成时继续保留。", terminals: ["老人中控屏"], priority: "高", lastTriggeredAt: "2026-08-21 08:00", icon: "日程", enabled: true },
  { id: "RP-EVENT-ALBUM", group: "事件触发提醒", source: "新相册内容", trigger: "老人收到尚未查看的照片、视频或混合影像批次时生成。", stop: "照片已打开且视频已开始播放，所有新家庭影像都已查看后退出。", terminals: ["老人中控屏"], priority: "低", lastTriggeredAt: "2026-08-19 20:12", icon: "相册", enabled: true },
  { id: "RP-FALLBACK-AI-VOICE", group: "兜底展示", source: "AI语音兜底", trigger: "P1、时间提醒池、家庭互动池和内容推荐池均无有效候选时展示。", stop: "任一有效候选出现时立即让位；不进入消息队列，不产生未读或待处理状态。", terminals: ["老人中控屏"], priority: "兜底", lastTriggeredAt: "", icon: "AI", enabled: true, fixed: true, queueExcluded: true },
];

const reminderSourceIcons = {
  "社区公告": Bell,
  "生活资讯": BookOpen,
  "警惕事项": AlertTriangle,
  "社区活动": CalendarDays,
  "社区活动推广": CalendarDays,
  "新来电": RadioTower,
  "活动开始提醒": CalendarDays,
  "未读留言": MessageSquareText,
  "到期日程": CalendarDays,
  "新相册内容": Images,
  "AI语音兜底": Sparkles,
};

function ReminderSourceIcon({ source }) {
  const SourceIcon = reminderSourceIcons[source] || Bell;
  return <span className="policy-source-icon" aria-hidden="true"><SourceIcon size={18} strokeWidth={1.8}/></span>;
}

function ReminderPoliciesPage({ policies }) {
  const coveredTerminals = [...new Set(policies.filter((item) => item.enabled).flatMap((item) => item.terminals))];
  const enabledCount = policies.filter((item) => item.enabled).length;
  const contentCount = policies.filter((item) => item.group === "内容发布提醒").length;
  const eventCount = policies.filter((item) => item.group === "事件触发提醒").length;
  const fallbackCount = policies.filter((item) => item.group === "兜底展示").length;
  const priorityRank = { 高: 0, 中: 1, 低: 2, 兜底: 3 };
  const rows = [...policies].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || (a.group === b.group ? 0 : a.group === "事件触发提醒" ? -1 : 1) || String(b.lastTriggeredAt || "").localeCompare(String(a.lastTriggeredAt || "")));
  return <>
    <div className="page-heading"><div><h1>消息推送</h1><p>查看平台固定消息的触发、终止与接收范围</p></div></div>
    <div className="reminder-policy-overview">
      <div><div className="admin-metric-heading"><span>推送规则</span><MetricHelp label="推送规则指标说明" content={`内容发布 ${contentCount} 项 · 事件触发 ${eventCount} 项 · 兜底展示 ${fallbackCount} 项`}/></div><b>{policies.length}</b></div>
      <div><div className="admin-metric-heading"><span>当前生效</span><MetricHelp label="当前生效指标说明" content="当前作为平台固定规则生效的数量"/></div><b>{enabledCount}</b></div>
      <div><div className="admin-metric-heading"><span>覆盖终端</span><MetricHelp label="覆盖终端指标说明" content={coveredTerminals.join("、")}/></div><b>{coveredTerminals.length}</b></div>
    </div>
    <section className="panel management-panel reminder-policy-panel">
      <div className="table-scroll"><table className="reminder-policy-table"><thead><tr><th>消息来源</th><th><div className="admin-metric-heading"><span>消息类型</span><MetricHelp label="消息类型说明" content="内容发布：已开启推荐同步的内容发布后进入推荐池；事件触发：业务事件发生或达到预设提醒时间时生成；兜底展示：没有待展示内容时由系统提供入口，不进入消息队列。"/></div></th><th>触发条件</th><th>终止条件</th><th>接收终端</th><th>状态</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td><div className="policy-source-cell"><ReminderSourceIcon source={item.source}/><div><b>{item.source}</b></div></div></td><td><span className={`reminder-type-tag ${item.group === "事件触发提醒" ? "reminder-type-tag--event" : item.group === "兜底展示" ? "reminder-type-tag--fallback" : "reminder-type-tag--content"}`}>{item.group.replace("提醒", "")}</span></td><td className="reminder-rule-copy">{item.trigger}</td><td className="reminder-rule-copy">{item.stop || "—"}</td><td><div className="reminder-terminal-tags">{item.terminals.map((terminal) => <span key={terminal}>{terminal}</span>)}</div></td><td><StatusTag>{item.integrationStatus || "当前生效"}</StatusTag></td></tr>)}</tbody></table></div>
    </section>
  </>;
}

function RecommendationStrategyPage({ strategies, reminderPolicies, communityName, acceptanceScenario = "normal", calendarInsert, onCreate, onEdit, onToggle, onDelete, activitySyncError }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("全部类型");
  const [status, setStatus] = useState("全部状态");
  const [calendarMonth, setCalendarMonth] = useState({ year: 2026, month: 7 });
  const [calendarMode, setCalendarMode] = useState("month");
  const [selectedDate, setSelectedDate] = useState(recommendationMockNow.slice(0, 10));
  const [dateFilterEnabled, setDateFilterEnabled] = useState(false);
  const [activeView, setActiveView] = useState("calendar");
  const [scheduleOverrides, setScheduleOverrides] = useState(() => {
    try {
      const saved = window.localStorage.getItem(recommendationScheduleOverrideStorageKey);
      return saved ? sanitizeRecommendationScheduleOverrides(JSON.parse(saved)) : {};
    } catch {
      return {};
    }
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [planDeleteTarget, setPlanDeleteTarget] = useState(null);
  const [scheduleToast, setScheduleToast] = useState(null);
  const [daySortDrag, setDaySortDrag] = useState(null);
  const [scheduleEditing, setScheduleEditing] = useState(null);
  const handledCalendarInsertRef = useRef("");
  const sortedStrategies = sortRecommendations(strategies);
  const todayKey = recommendationMockNow.slice(0, 10);
  const weekDays = buildRecommendationWeek(selectedDate);
  const calendarDays = calendarMode === "month" ? buildRecommendationCalendar(calendarMonth.year, calendarMonth.month) : weekDays;
  const calendarTitle = calendarMode === "month" ? `${calendarMonth.year} 年 ${calendarMonth.month + 1} 月` : formatRecommendationWeekRange(weekDays);
  useEffect(() => {
    setScheduleOverrides((current) => {
      const sanitized = sanitizeRecommendationScheduleOverrides(current);
      return JSON.stringify(sanitized) === JSON.stringify(current) ? current : sanitized;
    });
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem(recommendationScheduleOverrideStorageKey, JSON.stringify(scheduleOverrides));
      window.dispatchEvent(new Event("u2g:recommendation-schedule-updated"));
    } catch {
      // 原型环境禁用存储时保留当前会话状态。
    }
  }, [scheduleOverrides]);
  useEffect(() => {
    if (!scheduleToast) return undefined;
    const timer = window.setTimeout(() => setScheduleToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [scheduleToast]);
  const automaticDayItems = (date) => date === todayKey ? reminderPolicies.filter((policy) => recommendationCalendarReminderSources.has(policy.source)).map((policy, index) => ({
    id: `AUTO-${policy.id}`,
    automatic: true,
    policy,
    projectId: strategies[0]?.projectId || "",
    name: policy.source.endsWith("提醒") ? policy.source : `${policy.source}提醒`,
    sourceId: policy.id,
    sourceName: policy.trigger,
    sourceUpdatedAt: policy.lastTriggeredAt || `${date} 00:00`,
    type: ["社区公告", "新来电", "未读留言", "到期日程", "新相册内容"].includes(policy.source) ? "announcement" : policy.source === "生活资讯" ? "life_info" : policy.source === "警惕事项" ? "alert" : "activity",
    startsAt: `${date}T00:00`,
    endsAt: `${date}T23:59`,
    enabled: true,
    displayOrder: 90 + index,
    durationSeconds: 20,
    afterView: "continue",
    createdAt: `${date}T00:00`,
  })) : [];
  const toDayConfig = (item) => ({
    itemId: item.id,
    durationSeconds: item.dayDurationSeconds ?? item.durationSeconds,
    afterView: item.dayAfterView ?? item.afterView,
    ...(item.automatic ? {
      automatic: true,
      name: item.name,
      startsAt: item.startsAt,
      endsAt: item.endsAt,
      enabled: item.enabled,
    } : {}),
  });
  const defaultDayConfigs = (date) => (acceptanceScenario === "empty" ? [] : [...getRecommendationDayItems(sortedStrategies, date), ...automaticDayItems(date)].map(toDayConfig));
  const dayConfigs = (date, overrides = scheduleOverrides) => acceptanceScenario === "empty"
    ? []
    : (Object.prototype.hasOwnProperty.call(overrides, date)
      ? (overrides.__version === 2 ? overrides[date] : [...overrides[date], ...automaticDayItems(date).filter((item) => !overrides[date].some((config) => config.itemId === item.id)).map(toDayConfig)])
      : defaultDayConfigs(date));
  const dayItems = (date, overrides = scheduleOverrides) => dayConfigs(date, overrides).map((config) => {
    const item = strategies.find((candidate) => candidate.id === config.itemId) || automaticDayItems(date).find((candidate) => candidate.id === config.itemId);
    if (item?.type === "activity" && !item.automatic && !isRecommendationScheduledForDate(item, date)) return null;
    return item ? { ...item, ...config, dayDurationSeconds: config.durationSeconds, dayAfterView: config.afterView } : null;
  }).filter(Boolean);
  const selectedDayItems = dayItems(selectedDate);
  const setDayItems = (date, items) => setScheduleOverrides((current) => ({ ...current, __version: 2, [date]: items.map(toDayConfig) }));
  const selectedDateLabel = `${Number(selectedDate.slice(5, 7))}月${Number(selectedDate.slice(8, 10))}日`;
  const recommendationStatusCounts = strategies.reduce((counts, item) => {
    const availability = getRecommendationAvailability(item);
    if (Object.prototype.hasOwnProperty.call(counts, availability)) counts[availability] += 1;
    return counts;
  }, { "可展示": 0, "未生效": 0, "已失效": 0, "已停用": 0 });
  const unavailableSourceCount = strategies.filter((item) => getRecommendationAvailability(item) === "来源不可用").length;
  const moveCalendarPeriod = (offset) => {
    const next = calendarMode === "month"
      ? new Date(calendarMonth.year, calendarMonth.month + offset, 1)
      : new Date(`${selectedDate}T12:00:00`);
    if (calendarMode === "week") next.setDate(next.getDate() + offset * 7);
    const nextMonth = { year: next.getFullYear(), month: next.getMonth() };
    setCalendarMonth(nextMonth);
    setSelectedDate(formatRecommendationDate(nextMonth.year, nextMonth.month, next.getDate()));
    setDateFilterEnabled(false);
  };
  const goToRecommendationToday = () => {
    const today = new Date(`${todayKey}T12:00:00`);
    setCalendarMonth({ year: today.getFullYear(), month: today.getMonth() });
    setSelectedDate(todayKey);
    setDateFilterEnabled(false);
  };
  const changeCalendarMode = (mode) => {
    setCalendarMode(mode);
    const selected = new Date(`${selectedDate}T12:00:00`);
    setCalendarMonth({ year: selected.getFullYear(), month: selected.getMonth() });
  };
  const manageDate = (date) => {
    setSelectedDate(date);
  };
  useEffect(() => {
    if (!calendarInsert || handledCalendarInsertRef.current === calendarInsert.token) return;
    const source = strategies.find((item) => item.id === calendarInsert.itemId);
    if (!source) return;
    handledCalendarInsertRef.current = calendarInsert.token;
    const month = new Date(`${calendarInsert.date}T12:00:00`);
    setCalendarMonth({ year: month.getFullYear(), month: month.getMonth() });
    if (source.type === "activity" && !isRecommendationScheduledForDate(source, calendarInsert.date)) {
      setSelectedDate(calendarInsert.date);
      return;
    }
    const currentItems = dayItems(calendarInsert.date);
    if (!currentItems.some((item) => item.id === source.id)) setDayItems(calendarInsert.date, [...currentItems, source]);
    setSelectedDate(calendarInsert.date);
    setScheduleToast({ message: `${source.name}已新增并加入${Number(calendarInsert.date.slice(5, 7))}月${Number(calendarInsert.date.slice(8, 10))}日排期` });
  }, [calendarInsert, strategies]);
  const confirmDeleteSchedule = () => {
    const items = dayItems(deleteTarget.date);
    const index = items.findIndex((item) => item.id === deleteTarget.itemId);
    const deleted = items[index];
    if (!deleted) return;
    setDayItems(deleteTarget.date, items.filter((item) => item.id !== deleteTarget.itemId));
    setScheduleToast({ message: `已删除${Number(deleteTarget.date.slice(5, 7))}月${Number(deleteTarget.date.slice(8, 10))}日的“${deleted.name}”`, undo: { date: deleteTarget.date, index, config: toDayConfig(deleted) } });
    setDeleteTarget(null);
  };
  const confirmDeletePlan = async () => {
    const result = await onDelete(planDeleteTarget.id);
    if (result?.ok === false) throw new Error(result.message || "删除失败，请重试。");
    setScheduleOverrides((current) => Object.fromEntries(Object.entries(current).map(([date, configs]) => [date, Array.isArray(configs) ? configs.filter((config) => config.itemId !== planDeleteTarget.id) : configs])));
    setPlanDeleteTarget(null);
    setScheduleToast({ message: `已删除推荐计划“${planDeleteTarget.name}”及其日历排期` });
  };
  const undoDeleteSchedule = () => {
    const undo = scheduleToast?.undo;
    if (!undo) return;
    const items = dayItems(undo.date);
    const source = strategies.find((item) => item.id === undo.config.itemId) || automaticDayItems(undo.date).find((item) => item.id === undo.config.itemId);
    if (!source) return;
    const next = [...items];
    next.splice(Math.min(undo.index, next.length), 0, { ...source, dayDurationSeconds: undo.config.durationSeconds, dayAfterView: undo.config.afterView });
    setDayItems(undo.date, next);
    setSelectedDate(undo.date);
    setScheduleToast({ message: "已撤销删除，当天排期已恢复" });
  };
  const editScheduledItem = (date, item) => {
    setSelectedDate(date);
    if (item.automatic) setScheduleEditing({ date, item });
    else onEdit(item);
  };
  const handleChipKeyDown = (event, date, item) => {
    if (event.key === "Enter") {
      event.preventDefault();
      editScheduledItem(date, item);
    } else if (event.key === "Delete") {
      event.preventDefault();
      setDeleteTarget({ date, itemId: item.id, name: item.name });
    }
  };
  const rows = sortedStrategies.filter((item) => {
    const keyword = query.trim().toLowerCase();
    const availability = getRecommendationAvailability(item);
    return (!keyword || `${item.name}${item.id}${item.sourceName}${item.sourceId}`.toLowerCase().includes(keyword))
      && (type === "全部类型" || item.type === type)
      && (status === "全部状态" || availability === status)
      && (!dateFilterEnabled || isRecommendationScheduledForDate(item, selectedDate));
  });

  return (
    <>
      {activitySyncError && <p className="field-error" role="alert">{activitySyncError}</p>}
      <div className="page-heading"><div><h1>推荐策略</h1><p>配置老人端推荐内容的展示顺序、有效时间与轮换参数</p></div><button className="primary-button" onClick={() => onCreate(activeView === "calendar" ? selectedDate : undefined)}><Plus size={16}/>新增推荐内容</button></div>
      <div className="recommendation-calendar-summary"><div><div className="admin-metric-heading"><span>当前可展示</span><MetricHelp label="当前可展示指标说明" content="当前已启用、来源可用且处于生效时间的推荐内容"/></div><b>{recommendationStatusCounts["可展示"]}<small>条</small></b></div><div><div className="admin-metric-heading"><span>未生效</span><MetricHelp label="未生效指标说明" content="已启用、来源可用，但生效时间尚未到达的推荐内容"/></div><b>{recommendationStatusCounts["未生效"]}<small>条</small></b></div><div><div className="admin-metric-heading"><span>已失效</span><MetricHelp label="已失效指标说明" content="已启用、来源可用，但失效时间已过的推荐内容"/></div><b>{recommendationStatusCounts["已失效"]}<small>条</small></b></div><div><div className="admin-metric-heading"><span>已停用</span><MetricHelp label="已停用指标说明" content={`当前已停用的推荐内容${unavailableSourceCount ? `；另有 ${unavailableSourceCount} 条来源不可用内容未计入四项状态` : ""}`}/></div><b>{recommendationStatusCounts["已停用"]}<small>条</small></b></div></div>
      <div className="service-module-tabs recommendation-view-tabs" role="tablist" aria-label="推荐策略视图"><button type="button" role="tab" aria-selected={activeView === "calendar"} className={activeView === "calendar" ? "active" : ""} onClick={() => setActiveView("calendar")}>推荐日历</button><button type="button" role="tab" aria-selected={activeView === "content"} className={activeView === "content" ? "active" : ""} onClick={() => { setActiveView("content"); setDateFilterEnabled(false); }}>推荐计划</button></div>
      {activeView === "calendar" && <section className="panel recommendation-calendar-panel"><div className={`recommendation-calendar-layout ${calendarMode === "week" ? "week-view" : "month-view"}`}>
          <div className="recommendation-calendar-box">
            <div className="recommendation-calendar-toolbar"><div className="recommendation-calendar-navigation"><button type="button" aria-label={calendarMode === "month" ? "上个月" : "上一周"} onClick={() => moveCalendarPeriod(-1)}><ChevronLeft size={16}/></button><b>{calendarTitle}</b><button type="button" aria-label={calendarMode === "month" ? "下个月" : "下一周"} onClick={() => moveCalendarPeriod(1)}><ChevronRight size={16}/></button></div><div className="recommendation-calendar-toolbar-actions"><button type="button" className="recommendation-calendar-today" aria-label="回到今天" onClick={goToRecommendationToday}>今天</button><div className="recommendation-calendar-mode" role="group" aria-label="日历显示方式"><button type="button" aria-pressed={calendarMode === "week"} className={calendarMode === "week" ? "active" : ""} onClick={() => changeCalendarMode("week")}>周</button><button type="button" aria-pressed={calendarMode === "month"} className={calendarMode === "month" ? "active" : ""} onClick={() => changeCalendarMode("month")}>月</button></div></div></div>
            <div className="recommendation-calendar-weekdays">{["周一", "周二", "周三", "周四", "周五", "周六", "周日"].map((item) => <span key={item}>{item}</span>)}</div>
            <div className={`recommendation-calendar-grid ${calendarMode === "week" ? "week" : "month"}`}>{calendarDays.map((date, index) => {
              if (!date) return <span className="calendar-blank" key={`blank-${index}`}/>;
              const items = dayItems(date);
              const count = items.length;
              const hasNoSchedule = items.length === 0;
              return <div key={date} role="button" tabIndex="0" aria-label={`查看 ${date} 推荐内容，共${count}条`} className={`recommendation-calendar-day ${date === selectedDate ? "selected" : ""} ${date === todayKey ? "today" : ""}`} onClick={() => manageDate(date)} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); manageDate(date); } }}>
                <div className="recommendation-calendar-day-head"><span>{Number(date.slice(8, 10))}</span></div>
                <div className="recommendation-calendar-chips">{items.slice(0, calendarMode === "week" ? items.length : 2).map((item) => <button type="button" key={item.id} aria-label={`${item.name}，回车编辑，Delete删除`} className={`type-${item.type}`} onClick={(event) => event.stopPropagation()} onDoubleClick={() => editScheduledItem(date, item)} onKeyDown={(event) => handleChipKeyDown(event, date, item)}>{item.name}</button>)}{calendarMode === "month" && count > 2 && <small>+{count - 2}</small>}</div>
                {hasNoSchedule && <small className="recommendation-calendar-empty">无排期</small>}
              </div>;
            })}</div>
            <div className="recommendation-calendar-legend recommendation-type-legend" aria-label="推荐内容类型颜色说明"><b>内容类型</b>{recommendationTypes.map((item) => <span key={item.key}><i className={`type-${item.key}`}/>{item.label}</span>)}</div>
          </div>
          <div className="recommendation-day-preview">
            <div className="recommendation-day-preview-heading"><div><h4>当天排期</h4><span>{selectedDateLabel}</span></div></div>
            {selectedDayItems.length === 0 && <div className="recommendation-preview-empty"><CalendarDays size={22}/><div><b>当天暂无推荐内容</b><span>可通过页面右上角新增推荐内容。</span></div></div>}
            {selectedDayItems.length > 0 && <div className="recommendation-day-list">{selectedDayItems.map((item, index) => <div key={item.id} className={daySortDrag === item.id ? "sorting" : ""} onDragOver={(event) => { if (daySortDrag) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (!daySortDrag || daySortDrag === item.id) return; const items = dayItems(selectedDate); const sourceIndex = items.findIndex((candidate) => candidate.id === daySortDrag); const targetIndex = items.findIndex((candidate) => candidate.id === item.id); const next = [...items]; const [moved] = next.splice(sourceIndex, 1); next.splice(targetIndex, 0, moved); setDayItems(selectedDate, next); setDaySortDrag(null); setScheduleToast({ message: `已调整${selectedDateLabel}的展示顺序` }); }}><span className="recommendation-sort-handle" draggable onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; setDaySortDrag(item.id); }} onDragEnd={() => setDaySortDrag(null)} aria-label={`拖拽调整${item.name}顺序`}><GripVertical size={15}/></span><em>{index + 1}</em><span className="recommendation-day-title"><b>{item.name}</b></span><div className="recommendation-day-actions"><button type="button" className="table-action" onClick={() => editScheduledItem(selectedDate, item)}>编辑</button><button type="button" className="table-action danger-text" onClick={() => setDeleteTarget({ date: selectedDate, itemId: item.id, name: item.name })}>删除</button></div></div>)}</div>}
          </div>
        </div></section>}
      {activeView === "content" && <section className="panel recommendation-pool-panel">
        <div className="recommendation-list-toolbar">
          <div className="recommendation-list-filters"><div className="input-wrap"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索内容名称或来源"/></div><select className="select-control filter-select" value={type} onChange={(event) => setType(event.target.value)}><option>全部类型</option>{recommendationTypes.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select><select className="select-control filter-select" value={status} onChange={(event) => setStatus(event.target.value)}><option>全部状态</option><option>可展示</option><option>未生效</option><option>已失效</option><option>已停用</option><option>来源不可用</option></select>{dateFilterEnabled && <button type="button" className="recommendation-date-chip" onClick={() => setDateFilterEnabled(false)}>{selectedDateLabel}排期 <X size={13}/></button>}</div>
        </div>
        <div className="table-scroll">
          <table className="recommendation-table right-content-table"><thead><tr><th>推荐文案</th><th>内容来源</th><th>内容类型</th><th>生效时间 / 失效时间</th><th>当前状态</th><th className="sticky-right">操作</th></tr></thead><tbody>
            {rows.map((item) => { const availability = getRecommendationAvailability(item); const isThirdParty = item.type === "third_party_entertainment"; const enabled = item.sourceSyncEnabled ?? item.enabled; const availabilityTone = availability === "可展示" ? "success" : availability === "未生效" ? "info" : availability === "来源不可用" ? "warning" : "neutral"; return <tr key={item.id}><td><div className="strategy-title-cell"><b>{item.name}</b><small>创建 {item.createdAt.replace("T", " ")}</small></div></td><td><div className="stacked-cell recommendation-source-cell"><b>{item.sourceName || "未关联内容"}</b><small>{isThirdParty ? item.thirdPartyUrl || "来源链接不可用" : item.sourceStatus || "来源状态未知"}</small></div></td><td><b>{recommendationTypes.find((option) => option.key === item.type)?.label}</b></td><td><div className="stacked-cell"><b>{item.startsAt.replace("T", " ")}</b><small>至 {item.endsAt.replace("T", " ")}</small></div></td><td><StatusTag tone={availabilityTone}>{availability}</StatusTag></td><td className="sticky-right recommendation-actions"><button className="table-action" onClick={() => onEdit(item)}>编辑</button><button className={`table-action ${enabled ? "danger-text" : ""}`} onClick={() => onToggle(item.id)}>{enabled ? "停用" : "启用"}</button><button className="table-action danger-text" onClick={() => setPlanDeleteTarget(item)}>删除</button></td></tr>; })}
            {!rows.length && <tr><td colSpan="6"><div className="empty-table-state">暂无符合条件的推荐内容</div></td></tr>}
          </tbody></table>
        </div>
        <div className="pagination"><span>共 {strategies.length} 条推荐内容，筛选后展示 {rows.length} 条{dateFilterEnabled ? ` · 当前仅看 ${selectedDateLabel}` : ""}</span></div>
      </section>}
      {deleteTarget && <AdminConfirm title={`删除${Number(deleteTarget.date.slice(5, 7))}月${Number(deleteTarget.date.slice(8, 10))}日的“${deleteTarget.name}”？`} description="删除后，该内容当天不再展示，其他日期的排期和推荐计划不受影响。" confirmLabel="删除当天排期" icon={<Trash2 size={20}/>} onClose={() => setDeleteTarget(null)} onConfirm={confirmDeleteSchedule}/>}
      {planDeleteTarget && <AdminConfirm title={`删除推荐计划“${planDeleteTarget.name}”？`} description="删除后，该推荐计划将从推荐计划列表和所有推荐日历排期中移除。" confirmLabel="确认删除" icon={<Trash2 size={20}/>} onClose={() => setPlanDeleteTarget(null)} onConfirm={confirmDeletePlan}/>}
      {scheduleToast && <AdminToast message={scheduleToast.message} actionLabel={scheduleToast.undo ? "撤销" : undefined} onAction={scheduleToast.undo ? undoDeleteSchedule : undefined} onClose={() => setScheduleToast(null)}/>}
      {scheduleEditing && <RecommendationStrategyDrawer record={scheduleEditing.item} presetDate={scheduleEditing.date} safetyNews={[]} entertainmentEntries={[]} currentProject={{ id: scheduleEditing.item.projectId, name: communityName }} onClose={() => setScheduleEditing(null)} onSave={(saved) => { const items = dayItems(scheduleEditing.date).map((item) => item.id === saved.id ? { ...item, ...saved, automatic: true, policy: item.policy } : item); setDayItems(scheduleEditing.date, items); setScheduleEditing(null); setScheduleToast({ message: `已更新${selectedDateLabel}的“${saved.name}”` }); }}/>}
    </>
  );
}

function formatLocalDateTimeInput(date = new Date(), dateOverride = "") {
  const pad = (value) => String(value).padStart(2, "0");
  const localDate = dateOverride || `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${localDate}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function RecommendationStrategyDrawer({ record, presetDate, safetyNews, entertainmentEntries, activities = [], currentProject, onClose, onSave }) {
  const contentResources = (type) => safetyNews
    .filter((item) => item.type === type && getCommunityContentStatus(item) === "已发布")
    .map((item) => ({ id: item.id, name: item.title, category: item.type, summary: item.description || item.content, date: item.updatedAt, status: "已发布" }));
  const resourceGroups = {
    announcement: { label: "社区公告", items: contentResources("社区公告") },
    life_info: { label: "生活资讯", items: contentResources("生活资讯") },
    alert: { label: "警惕事项", items: contentResources("警惕事项") },
    activity: { label: "社区活动", items: activities
      .filter(item => isCommunityActivityRecommendationSource(item, currentProject?.id))
      .map(item => ({ id: item.id, name: item.title, category: item.activityScopeName, summary: item.description, date: item.updatedAt || item.publishedAt, status: "已发布", endAt: item.endAt, publishedAt: item.publishedAt })) },
    third_party_entertainment: { label: "平台娱乐入口", items: entertainmentEntries.map((item) => ({ id: item.id, name: item.name, category: item.category, summary: item.description, date: item.updatedAt, status: "已启用", url: item.entryUrl })) },
  };
  const [form, setForm] = useState(() => {
    const openedAt = new Date();
    return { projectId: currentProject?.id, name: "", type: "announcement", sourceId: "", sourceName: "", sourceUpdatedAt: "", thirdPartyUrl: "", startsAt: formatLocalDateTimeInput(openedAt, presetDate), endsAt: "", enabled: true, durationSeconds: 20, afterView: "continue", createdAt: recommendationMockNow, ...record };
  });
  const [errors, setErrors] = useState({});
  const [resourcePickerOpen, setResourcePickerOpen] = useState(false);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const isEditing = Boolean(record);
  const isThirdParty = form.type === "third_party_entertainment";
  const isActivity = form.type === "activity" && !form.automatic;
  const currentGroup = resourceGroups[form.type];
  const activeResource = currentGroup?.items.find((item) => item.id === form.sourceId);
  const selectedResource = activeResource || (currentGroup && form.sourceId ? { id: form.sourceId, name: form.sourceName, date: form.sourceUpdatedAt, category: recommendationTypes.find((item) => item.key === form.type)?.label, summary: "当前推荐已关联的来源内容", status: isActivity ? "来源不可用" : isThirdParty ? "已停用" : "已发布", url: form.thirdPartyUrl } : null);
  const changeType = (type) => setForm((current) => ({ ...current, type, sourceId: "", sourceName: "", sourceUpdatedAt: "", thirdPartyUrl: "" }));
  const selectResource = (resource) => {
    setForm((current) => ({ ...current, sourceId: resource.id, sourceName: resource.name, sourceUpdatedAt: resource.date, thirdPartyUrl: resource.url || "", name: resource.url || current.type === "activity" && current.name === current.sourceName ? resource.name : current.name || resource.name }));
    setErrors((current) => ({ ...current, sourceId: "" }));
    setResourcePickerOpen(false);
  };
  const save = () => {
    const nextErrors = {};
    if (!isEditing && !form.sourceId) nextErrors.sourceId = isThirdParty ? "请选择平台已启用的娱乐入口" : "请选择需要推荐的来源内容";
    else if (!isEditing && isThirdParty && !currentGroup.items.some((item) => item.id === form.sourceId)) nextErrors.sourceId = "当前娱乐入口已停用，请重新选择平台已启用的入口";
    if (!isThirdParty && !form.name.trim()) nextErrors.name = "请输入内容名称";
    if (!form.startsAt || !form.endsAt) nextErrors.validity = "请选择生效和失效时间";
    if (form.startsAt && form.endsAt && form.startsAt >= form.endsAt) nextErrors.validity = "失效时间必须晚于生效时间";
    if (isActivity && (!isEditing || form.enabled)) {
      if (!activeResource) nextErrors.sourceId = "请选择当前社区已发布且未结束的活动";
      else {
        const { publishAt, endAt } = communityActivitySourceBounds(activeResource);
        if (form.startsAt >= endAt || form.endsAt < publishAt) nextErrors.validity = "推荐时段须与活动发布后、结束前的时段有交集";
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const { sourceUnavailable: _sourceUnavailable, activityEndsAt: _activityEndsAt, activityPublishedAt: _activityPublishedAt, audience: _audience, displayOrder: _displayOrder, ...cleanForm } = form;
    const source = isEditing ? {
      type: record.type,
      sourceId: record.sourceId,
      sourceName: record.sourceName,
      sourceUpdatedAt: record.sourceUpdatedAt,
      thirdPartyUrl: record.thirdPartyUrl || "",
    } : {
      type: form.type,
      sourceId: selectedResource.id,
      sourceName: selectedResource.name,
      sourceUpdatedAt: selectedResource.date,
      thirdPartyUrl: isThirdParty ? selectedResource.url : "",
    };
    const result = onSave({ ...cleanForm, ...source, ...(isActivity ? { activityId: source.sourceId, activityRecommendationConfigured: true } : {}), scheduleDate: presetDate || (isActivity && !isEditing ? form.startsAt.slice(0, 10) : ""), name: isThirdParty ? source.sourceName : form.name.trim(), enabled: form.enabled, ...(isEditing ? { displayOrder: record.displayOrder } : {}), durationSeconds: Number(form.durationSeconds) });
    if (result?.ok === false) setErrors({ sourceId: result.message });
  };
  return (
    <div className="drawer-layer">
      <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
      <aside className="drawer recommendation-drawer" role="dialog" aria-modal="true" aria-label={record ? "编辑推荐内容" : "新增推荐内容"}>
        <header><div><h2>{record ? "编辑推荐内容" : "新增推荐内容"}</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
        <div className="drawer-body"><div className="form-section">
          <h3>内容信息</h3>
          {!isEditing && <><label><span>内容类型 *</span><select className="select-control form-select-native" value={form.type} onChange={(event) => changeType(event.target.value)}>{recommendationTypes.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select></label>
          <div className="recommendation-resource-field"><span>{isThirdParty ? "娱乐入口" : "关联内容"} *</span><button type="button" className={`strategy-resource-picker-trigger ${selectedResource ? "selected" : ""}`} onClick={() => setResourcePickerOpen(true)}>{selectedResource ? <><span><b>{selectedResource.name}</b><small>{selectedResource.id} · {isThirdParty ? selectedResource.url : `更新 ${selectedResource.date}`}</small></span><em>更换</em></> : <><span><b>请选择{currentGroup.label}</b><small>{isThirdParty ? "只能引用平台已启用的娱乐入口" : "推荐必须关联一条当前社区已发布的来源内容"}</small></span><em>选择</em></>}</button>{errors.sourceId && <small className="field-error">{errors.sourceId}</small>}</div></>}
          <label><span>内容名称 *</span><input value={form.name} disabled={isThirdParty} onChange={(event) => update("name", event.target.value)} placeholder="例如：明早一起练太极"/>{errors.name && <small className="field-error">{errors.name}</small>}</label>
          {isActivity && isEditing && <div className="recommendation-resource-field"><span>关联活动</span><b>{selectedResource?.name || "活动待确认"}</b><small className="assist-text">{selectedResource?.status}</small>{errors.sourceId && <small className="field-error">{errors.sourceId}</small>}</div>}
          <div className="form-row"><label><span>生效时间 *</span><input type="datetime-local" value={form.startsAt} onChange={(event) => update("startsAt", event.target.value)}/></label><label><span>失效时间 *</span><input type="datetime-local" value={form.endsAt} onChange={(event) => update("endsAt", event.target.value)}/></label></div>{errors.validity && <small className="field-error">{errors.validity}</small>}
          {isActivity && <small className="assist-text">按新加坡时间排期；活动下架或结束后不再推荐，报名按活动自身规则。</small>}
          <label><span>启用状态 *</span><div className="strategy-enable-options compact-options"><button type="button" className={form.enabled ? "active" : ""} onClick={() => update("enabled", true)}><b>启用</b></button><button type="button" className={!form.enabled ? "active" : ""} onClick={() => update("enabled", false)}><b>停用</b></button></div></label>
        </div></div>
        <footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={save}>保存内容</button></footer>
      </aside>
      {resourcePickerOpen && currentGroup && <RecommendationResourcePicker group={currentGroup} selectedId={form.sourceId} onClose={() => setResourcePickerOpen(false)} onConfirm={selectResource}/>}
    </div>
  );
}

function RecommendationResourcePicker({ group, selectedId, onClose, onConfirm }) {
  const initialFilters = { query: "", category: "全部分类" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [selected, setSelected] = useState(selectedId);
  const categories = ["全部分类", ...new Set(group.items.map((item) => item.category).filter(Boolean))];
  const rows = [...group.items].filter((item) => {
    const keyword = filters.query.trim().toLowerCase();
    return (!keyword || [item.name, item.summary, item.category, item.date].some((value) => `${value || ""}`.toLowerCase().includes(keyword)))
      && (filters.category === "全部分类" || item.category === filters.category);
  }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const selectedResource = group.items.find((item) => item.id === selected);
  const reset = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
  };
  return <div className="modal-layer recommendation-resource-picker-layer"><button className="modal-backdrop" aria-label="关闭资源选择弹窗" onClick={onClose}/><section className="recommendation-resource-picker" role="dialog" aria-modal="true" aria-label={`选择${group.label}`}>
    <header><div><h3>选择{group.label}</h3></div><button className="icon-button" onClick={onClose}><X size={18}/></button></header>
    <div className="recommendation-resource-filters"><label><span>搜索资源</span><div className="input-wrap"><Search size={16}/><input autoFocus value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="标题、摘要、分类或日期"/></div></label><label><span>内容分类</span><select className="select-control form-select-native" value={draftFilters.category} onChange={(event) => setDraftFilters((current) => ({ ...current, category: event.target.value }))}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><div><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div></div>
    <div className="recommendation-resource-toolbar"><span>共 {rows.length} 条可用资源</span><span>最新内容优先</span></div>
    <div className="recommendation-resource-list">{rows.map((item) => <button type="button" key={item.id} className={`recommendation-resource-item ${selected === item.id ? "selected" : ""}`} onClick={() => setSelected(item.id)}><span className="resource-radio"/><span className="resource-main"><span><b>{item.name}</b><StatusTag>{item.status}</StatusTag></span><small>{item.summary || "暂无内容摘要"}</small></span><span className="resource-category"><small>分类</small><b>{item.category || "未分类"}</b></span><span className="resource-date"><small>上传/更新时间</small><b>{item.date || "时间待补充"}</b></span></button>)}{!rows.length && <div className="elderly-picker-empty"><Search size={22}/><b>{group.label === "社区活动" && !group.items.length ? "当前社区暂无可推荐的活动" : "未找到匹配资源"}</b><span>{group.label === "社区活动" && !group.items.length ? "活动发布后、结束前可加入推荐。" : "请调整搜索词或内容分类"}</span></div>}</div>
    <footer><span>{selectedResource ? `已选择：${selectedResource.name}` : "请选择一条资源"}</span><div><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={!selectedResource} onClick={() => onConfirm(selectedResource)}>确认选择</button></div></footer>
  </section></div>;
}

function getEmergencyEventMetrics(event) {
  const notificationCount = event.notifications.length;
  const deliveredCount = event.notifications.filter((item) => item.deliveryStatus === "已送达").length;
  const failedCount = event.notifications.filter((item) => item.deliveryStatus === "发送失败").length;
  const viewedCount = event.notifications.filter((item) => item.viewedAt).length;
  return { notificationCount, deliveredCount, failedCount, viewedCount };
}

function getEmergencyNotificationResult(event) {
  const { failedCount, notificationCount, viewedCount } = getEmergencyEventMetrics(event);
  if (!notificationCount) return "暂无绑定子女";
  if (failedCount > 0 && failedCount < notificationCount) return "部分通知失败";
  if (failedCount === notificationCount && notificationCount > 0) return "通知失败";
  return viewedCount === notificationCount ? "已查看" : "已通知";
}

function EmergencyHelpPage({ events, elderlyRecords, onOpen }) {
  const initialFilters = { query: "", project: "全部项目", status: "全部状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const today = "2026-07-28";
  const rows = events.map((event) => ({ ...event, elderly: elderlyRecords.find((item) => item.id === event.elderlyId), ...getEmergencyEventMetrics(event) })).filter((event) => {
    const keyword = filters.query.trim().toLowerCase();
    const matchesKeyword = !keyword || [event.id, event.elderly?.name, event.elderly?.phone, event.sourceDevice].some((value) => `${value || ""}`.toLowerCase().includes(keyword));
    const matchesProject = filters.project === "全部项目" || event.elderly?.project === filters.project;
    const matchesStatus = filters.status === "全部状态" || event.status === filters.status;
    return matchesKeyword && matchesProject && matchesStatus;
  });
  const counts = {
    waiting: events.filter((event) => event.status === "待接听").length,
    processing: events.filter((event) => event.status === "处理中").length,
    completed: events.filter((event) => event.startedAt.startsWith(today) && event.status === "已完成").length,
  };
  const projects = ["全部项目", ...new Set(elderlyRecords.map((record) => record.project))];
  const reset = () => { setDraftFilters(initialFilters); setFilters(initialFilters); };

  return <>
    <div className="page-heading"><div><h1>在线协助</h1><p>查看老人发起的协助事件，由呼叫中心负责联系与处置，后台运营记录进度和结果</p></div></div>
    <div className="emergency-overview-grid">
      <div><div className="admin-metric-heading"><span>待接听</span><MetricHelp label="待接听指标说明" content="呼叫中心尚未接听"/></div><b className={counts.waiting ? "danger" : ""}>{counts.waiting}</b></div>
      <div><div className="admin-metric-heading"><span>处理中</span><MetricHelp label="处理中指标说明" content="呼叫中心正在处理"/></div><b>{counts.processing}</b></div>
      <div><div className="admin-metric-heading"><span>今日已完成</span><MetricHelp label="今日已完成指标说明" content="已填写处理说明并完成事件"/></div><b>{counts.completed}</b></div>
    </div>
    <section className="panel management-panel emergency-help-panel">
      <div className="filters emergency-help-filters">
        <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="老人姓名、手机号、设备或事件编号"/></div></label>
        <label><span>所属项目</span><select className="select-control filter-select wide" value={draftFilters.project} onChange={(event) => setDraftFilters((current) => ({ ...current, project: event.target.value }))}>{projects.map((project) => <option key={project}>{project}</option>)}</select></label>
        <label><span>主状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}>{["全部状态", ...emergencyAssistanceStatuses].map((status) => <option key={status}>{status}</option>)}</select></label>
        <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div>
      </div>
      <div className="table-scroll"><table className="emergency-help-table"><thead><tr><th>老人</th><th>发起时间</th><th>来源设备</th><th>主状态</th><th>呼叫中心</th><th>子女通知</th><th>当前处理人</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {rows.map((event) => <tr key={event.id}><td>{event.elderly ? <button className="emergency-elderly-cell" onClick={() => onOpen(event)}><span>{event.elderly.name.slice(-1)}</span><div><b>{event.elderly.name}</b><small>{event.elderly.project}</small></div></button> : "老人档案已移除"}</td><td><div className="stacked-cell"><b>{event.startedAt}</b><small>{event.id}</small></div></td><td><div className="stacked-cell"><b>{event.sourceDevice}</b><small>{event.sourceDeviceId}</small></div></td><td><StatusTag>{event.status}</StatusTag></td><td><div className="stacked-cell"><b>{event.callCenter.status}</b><small>{event.callCenter.agent}</small></div></td><td><div className="stacked-cell"><b className={event.failedCount ? "metric-danger" : "metric-success"}>{getEmergencyNotificationResult(event)}</b><small>{event.viewedCount} 人查看</small></div></td><td>{event.handler}</td><td className="sticky-right"><button className="table-action" onClick={() => onOpen(event)}>详情</button></td></tr>)}
        {!rows.length && <tr><td colSpan="8"><div className="empty-table-state">暂无符合条件的在线协助事件</div></td></tr>}
      </tbody></table></div>
      <div className="pagination"><span>当前展示 {rows.length} 条数据</span></div>
    </section>
  </>;
}

function EmergencyHelpDrawer({ event, elderly, onClose, onRetry, onSaveProcessing, onComplete }) {
  const metrics = getEmergencyEventMetrics(event);
  const [form, setForm] = useState({ result: event.result || "" });
  const [error, setError] = useState("");
  const isClosed = event.status === "已完成";
  const notificationRows = <div className="emergency-contact-table-wrap"><table className="emergency-contact-table"><thead><tr><th>姓名 / 关系</th><th>联系电话</th><th>送达状态</th><th>查看状态</th><th>失败原因 / 重试</th><th>操作</th></tr></thead><tbody>{event.notifications.map((contact) => <tr key={contact.id}><td><div className="stacked-cell"><b>{contact.name}</b><small>{contact.relation}</small></div></td><td>{contact.phone}</td><td><StatusTag>{contact.deliveryStatus}</StatusTag></td><td>{contact.viewedAt ? <div className="stacked-cell"><b>已查看</b><small>{contact.viewedAt}</small></div> : <StatusTag>未查看</StatusTag>}</td><td><div className="stacked-cell"><b>{contact.failureReason || "—"}</b><small>{contact.retryCount ? `已重试 ${contact.retryCount} 次` : `最近发送 ${contact.lastAttemptAt}`}</small></div></td><td>{contact.deliveryStatus === "发送失败" ? <button className="table-action" onClick={() => onRetry(event.id, contact.id)}>重新通知</button> : "—"}</td></tr>)}{!event.notifications.length && <tr><td colSpan="6"><div className="empty-table-state">暂无已绑定子女</div></td></tr>}</tbody></table></div>;
  const saveProcessing = () => { onSaveProcessing(event.id, form); setError(""); };
  const complete = () => {
    if (!form.result.trim()) { setError("完成事件前请填写处理说明"); return; }
    onComplete(event.id, { ...form, result: form.result.trim() });
    setError("");
  };
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer emergency-help-drawer" role="dialog" aria-modal="true" aria-label="在线协助详情">
    <header><h2>在线协助详情</h2><button className="icon-button" aria-label="关闭" onClick={onClose}><X size={19}/></button></header>
    <div className="drawer-body">
      <ArchiveSubjectSummary name={elderly?.name || "老人档案已移除"} details={[event.id, `发起于 ${event.startedAt}`]}/>
      <div className="emergency-event-hero"><span className="emergency-event-icon"><AlertTriangle size={16}/></span><div className="emergency-event-status"><small>主状态</small><StatusTag>{event.status}</StatusTag></div><div className="emergency-event-status"><small>呼叫中心状态</small><b>{event.callCenter.status}</b></div><div className="emergency-event-status"><small>子女通知</small><b>{getEmergencyNotificationResult(event)}</b></div></div>
      <section className="detail-section"><h3>老人及发起信息</h3><div className="info-grid"><div><span>老人姓名</span><b>{elderly?.name || "老人档案已移除"}</b></div><div><span>联系电话</span><b>{elderly?.phone || "待补充"}</b></div><div className="full"><span>档案地址</span><b>{elderly ? <ElderlyAddress record={elderly} fallback="—"/> : "—"}</b></div><div><span>设备编码</span><b className="mono">{event.sourceDeviceId || "—"}</b></div><div><span>发起时间</span><b>{event.startedAt}</b></div></div></section>
      <section className="detail-section"><h3>呼叫中心处理</h3><div className="info-grid"><div><span>最近呼叫</span><b>{event.callCenter.lastAttemptAt || "—"}</b></div><div><span>接听时间</span><b>{event.callCenter.answeredAt || "—"}</b></div><div className="full"><span>当前处理人</span><b>{event.handler}</b></div><div className="full"><span>呼叫结果</span><b className="emergency-call-center-note">{event.callCenter.result || "—"}</b></div></div></section>
      <section className="detail-section"><div className="detail-section-title"><h3>子女通知与联系状态</h3><span className="relation-count">{metrics.notificationCount} 人</span></div>{notificationRows}</section>
      <section className="detail-section emergency-processing-section"><h3>协助处理</h3><div className="emergency-processing-form"><label className="full"><span>处理说明 *</span><textarea rows="3" disabled={isClosed} value={form.result} onChange={(changeEvent) => { setForm((current) => ({ ...current, result: changeEvent.target.value })); setError(""); }} placeholder="记录联系过程、当前结果和后续安排"/></label></div>{error && <small className="field-error emergency-processing-error">{error}</small>}</section>
      {event.status === "已完成" && <section className="detail-section emergency-child-result-section"><h3>跨端结果预览</h3><div className="info-grid"><div><span>同步状态</span><StatusTag>{event.childResult?.status || "已同步"}</StatusTag></div><div><span>同步时间</span><b>{event.childResult?.publishedAt || event.completedAt || "—"}</b></div><div className="full"><span>结果摘要</span><b className="emergency-call-center-note">{event.childResult?.resultSummary || event.result || "—"}</b></div><div className="full"><span>呼叫中心备注</span><b className="emergency-call-center-note">{event.childResult?.callCenterNote || "—"}</b></div></div></section>}
      <section className="detail-section"><h3>事件时间线</h3><div className="emergency-timeline">{event.timeline.map((item, index) => <div className="emergency-timeline-item" key={`${item.time}-${index}`}><time>{item.time}</time><span className="emergency-timeline-axis" aria-hidden="true"><i/></span><div className="emergency-timeline-content"><b>{item.title}</b><p>{item.detail}</p></div></div>)}</div></section>
      {isClosed && <section className="detail-section emergency-end-result"><h3>完成信息</h3><div className="info-grid"><div><span>最终状态</span><StatusTag>{event.status}</StatusTag></div><div><span>完成时间</span><b>{event.completedAt || "—"}</b></div><div><span>操作人</span><b>{event.completedBy || "—"}</b></div></div></section>}
    </div>
    <footer className="emergency-help-footer"><button className="secondary-button" onClick={onClose}>关闭</button>{event.status === "处理中" && <div className="emergency-help-footer-actions"><button className="secondary-button" onClick={saveProcessing}>保存处理信息</button><button className="primary-button" onClick={complete}>完成事件</button></div>}</footer>
  </aside></div>;
}

function ReminderDrawer({ record, elderlyRecords, initialElderlyId = "", lockElderly = false, onClose, onSave }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const initialRepeat = record?.repeat || "仅一次";
  const [weeklyDays, setWeeklyDays] = useState(() => initialRepeat.match(/周[一二三四五六日]/g) || []);
  const [form, setForm] = useState(() => ({ elderlyId: initialElderlyId, type: "日常提醒", title: "", date: "2026-07-30", time: "09:00", repeat: "仅一次", note: "", ...record, dosage: record?.dosage || "", usage: record?.usage || (record?.type === "用药提醒" ? record?.note || "" : "") }));
  const elderly = elderlyRecords.find((record) => record.id === form.elderlyId || formatDisplayId(record.id) === form.elderlyId);
  const repeatMode = form.repeat.startsWith("每周") ? "每周" : form.repeat;
  const weekdayOptions = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "", ...(field === "dosage" || field === "usage" ? { medicationDetails: "" } : {}) }));
  };
  const selectRepeatMode = (mode) => {
    update("repeat", mode);
    if (mode !== "每周") setWeeklyDays([]);
  };
  const toggleWeekday = (day) => {
    setWeeklyDays((current) => current.includes(day) ? current.filter((item) => item !== day) : weekdayOptions.filter((item) => current.includes(item) || item === day));
    setErrors((current) => ({ ...current, repeat: "" }));
  };
  const selectElderly = (elderlyId) => {
    update("elderlyId", elderlyId);
    setErrors((current) => ({ ...current, elderlyId: "" }));
    setPickerOpen(false);
  };
  const save = () => {
    const nextErrors = {};
    if (!elderly) nextErrors.elderlyId = "请选择所属老人";
    if (!form.title.trim()) nextErrors.title = "请输入提醒名称";
    if (!form.date) nextErrors.date = "请选择提醒日期";
    if (!form.time) nextErrors.time = "请选择提醒时间";
    if (repeatMode === "每周" && !weeklyDays.length) nextErrors.repeat = "请至少选择一个星期";
    if (form.type === "用药提醒" && !form.dosage.trim() && !form.usage.trim()) nextErrors.medicationDetails = "剂量或用法至少填写一项";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSave({ ...form, elderlyId: elderly.id, title: form.title.trim(), repeat: repeatMode === "每周" ? `每${weeklyDays.join("、")}` : repeatMode, dosage: form.dosage.trim(), usage: form.usage.trim(), note: form.note.trim() });
  };

  return (
    <div className="drawer-layer">
      <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
      <aside className="drawer reminder-drawer" role="dialog" aria-modal="true" aria-label={record ? "编辑提醒" : "新建提醒"}>
        <header><div><h2>{record ? "编辑提醒" : "新建提醒"}</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
        <div className="drawer-body">
          <div className="form-section">
            <h3>提醒对象</h3>
            <label><span>所属老人 *</span><button type="button" className="elderly-picker-trigger" onClick={() => !lockElderly && setPickerOpen(true)} disabled={lockElderly}>{elderly ? <><span><b>{elderly.name}</b><small>{elderly.project}</small></span>{!lockElderly && <em>更换</em>}</> : <><span className="placeholder">请选择所属老人</span><em>选择</em></>}</button>{errors.elderlyId && <small className="field-error">{errors.elderlyId}</small>}</label>
            {elderly && <div className="selected-elderly-card"><Home size={18}/><div><b><ElderlyAddress record={elderly}/></b><small>{elderly.project} · {elderly.community}</small></div></div>}
            <h3>提醒内容</h3>
            <label><span>提醒类型 *</span><div className="reminder-type-options"><button type="button" className={form.type === "用药提醒" ? "active" : ""} onClick={() => update("type", "用药提醒")}><Bell size={17}/>用药提醒</button><button type="button" className={form.type === "日常提醒" ? "active" : ""} onClick={() => update("type", "日常提醒")}><CalendarDays size={17}/>日常提醒</button></div></label>
            <label><span>提醒名称 *</span><input value={form.title} onChange={(event) => update("title", event.target.value)} placeholder={form.type === "用药提醒" ? "例如：早间降压药" : "例如：下午去复诊"}/>{errors.title && <small className="field-error">{errors.title}</small>}</label>
            <div className="form-row"><label><span>提醒日期 *</span><input type="date" value={form.date} onChange={(event) => update("date", event.target.value)}/>{errors.date && <small className="field-error">{errors.date}</small>}</label><label><span>提醒时间 *</span><input type="time" value={form.time} onChange={(event) => update("time", event.target.value)}/>{errors.time && <small className="field-error">{errors.time}</small>}</label></div>
            <label><span>重复方式 *</span><div className="reminder-repeat-options">{["仅一次", "每天", "每周"].map((item) => <button type="button" className={repeatMode === item ? "active" : ""} key={item} onClick={() => selectRepeatMode(item)}>{item}</button>)}</div>{repeatMode === "每周" && <div className="reminder-weekday-options" aria-label="每周重复日期">{weekdayOptions.map((day) => <button type="button" aria-pressed={weeklyDays.includes(day)} className={weeklyDays.includes(day) ? "active" : ""} key={day} onClick={() => toggleWeekday(day)}>{day}</button>)}</div>}{errors.repeat && <small className="field-error">{errors.repeat}</small>}</label>
            {form.type === "用药提醒" && <><div className="form-row"><label><span>剂量</span><input value={form.dosage} onChange={(event) => update("dosage", event.target.value)} placeholder="例如：1 片"/></label><label><span>用法</span><input value={form.usage} onChange={(event) => update("usage", event.target.value)} placeholder="例如：早餐后服用"/></label></div>{errors.medicationDetails && <small className="field-error reminder-medication-error">{errors.medicationDetails}</small>}</>}
            <label><span>事项说明（选填）</span><textarea rows="4" value={form.note} onChange={(event) => update("note", event.target.value)} placeholder="请输入就诊准备、注意事项等补充说明"/></label>
            {record && <><h3>最近修改信息</h3><div className="reminder-edit-metadata"><div><span>最近修改人</span><b>{record.updatedBy || record.createdBy}</b></div><div><span>最近修改时间</span><b>{record.updatedAt || record.createdAt}</b></div></div></>}
          </div>
        </div>
        <footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={save}>{record ? "保存修改" : "保存提醒"}</button></footer>
      </aside>
      {pickerOpen && !lockElderly && <ElderlyPickerModal records={elderlyRecords} value={form.elderlyId} onClose={() => setPickerOpen(false)} onConfirm={selectElderly}/>}
    </div>
  );
}

function ElderlyPickerModal({ records, value, onClose, onConfirm }) {
  const initialFilters = { query: "", project: "全部项目" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [selectedId, setSelectedId] = useState(value);
  const projectOptions = ["全部项目", ...new Set(records.map((record) => record.project).filter(Boolean))];
  const filteredRecords = records.filter((record) => {
    const keyword = filters.query.trim().toLowerCase();
    const matchesKeyword = !keyword || [
      record.name,
      formatDisplayId(record.id),
      record.phone,
      record.project,
      record.community,
      formatSingaporeAddressText(record),
    ].some((field) => `${field || ""}`.toLowerCase().includes(keyword));
    return matchesKeyword && (filters.project === "全部项目" || record.project === filters.project);
  });
  const searchRecords = () => setFilters(draftFilters);
  const resetFilters = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
  };

  return (
    <div className="modal-layer elderly-picker-layer">
      <button className="modal-backdrop" aria-label="关闭老人选择弹窗" onClick={onClose}/>
      <section className="elderly-picker-dialog" role="dialog" aria-modal="true" aria-label="选择所属老人">
        <header>
          <div><h3>选择所属老人</h3></div>
          <button className="icon-button" onClick={onClose}><X size={18}/></button>
        </header>
        <div className="elderly-picker-filters">
          <label>
            <span>搜索老人</span>
            <div className="input-wrap"><Search size={16}/><input autoFocus value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") searchRecords(); }} placeholder="姓名、电话、档案号或地址"/></div>
          </label>
          <label>
            <span>所属项目</span>
            <select className="select-control form-select-native" value={draftFilters.project} onChange={(event) => setDraftFilters((current) => ({ ...current, project: event.target.value }))}>
              {projectOptions.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <div className="elderly-picker-filter-actions">
            <button className="primary-button" onClick={searchRecords}><Search size={15}/>查询</button>
            <button className="secondary-button" onClick={resetFilters}><RefreshCw size={15}/>重置</button>
          </div>
        </div>
        <div className="elderly-picker-toolbar">共 {filteredRecords.length} 位老人</div>
        <div className="elderly-picker-list">
          {filteredRecords.map((record) => {
            const selected = selectedId === formatDisplayId(record.id);
            return (
              <button
                type="button"
                className={`elderly-picker-item ${selected ? "selected" : ""}`}
                key={record.id}
                onClick={() => setSelectedId(formatDisplayId(record.id))}
              >
                <span className="elderly-picker-avatar">{record.name?.slice(-1)}</span>
                <span className="elderly-picker-main">
                  <span><b>{record.name}</b><small>{formatDisplayId(record.id)}</small></span>
                  <small>{record.project} · {record.community}</small>
                  <small><ElderlyAddress record={record} fallback="地址待补充"/></small>
                </span>
                <span className="elderly-picker-meta">
                  <small>已定义房间</small>
                  <b>{record.rooms?.length || 0} 个</b>
                </span>
                <i aria-hidden="true"/>
              </button>
            );
          })}
          {!filteredRecords.length && (
            <div className="elderly-picker-empty"><Search size={22}/><b>未找到匹配的老人</b><span>请调整搜索词或所属项目</span></div>
          )}
        </div>
        <footer>
          <span>{selectedId ? "已选择 1 位老人" : "请选择一位老人"}</span>
          <div><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={!selectedId} onClick={() => onConfirm(selectedId)}>确认选择</button></div>
        </footer>
      </section>
    </div>
  );
}

function SensorInstallDrawer({ sensors, elderlyRecords, initialElderlyId = "", onClose, onSave }) {
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [onlinePassed, setOnlinePassed] = useState(false);
  const [activityPassed, setActivityPassed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [form, setForm] = useState({ sn: "", name: "房间活动感知器", model: "U2G Motion S1", elderlyId: formatDisplayId(initialElderlyId), room: "", installer: "赵亚男" });
  const elderly = elderlyRecords.find((record) => record.id === form.elderlyId || formatDisplayId(record.id) === form.elderlyId);
  const roomName = form.room;
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const selectElderly = (elderlyId) => {
    setForm((current) => ({ ...current, elderlyId, room: "" }));
    setErrors((current) => ({ ...current, elderlyId: "" }));
    setPickerOpen(false);
  };
  const next = () => {
    const nextErrors = {};
    if (step === 1) {
      if (!form.sn.trim()) nextErrors.sn = "请输入设备 SN";
      if (sensors.some((item) => item.sn.toLowerCase() === form.sn.trim().toLowerCase())) nextErrors.sn = "该设备 SN 已存在";
      if (!form.name.trim()) nextErrors.name = "请输入设备名称";
      if (!form.model.trim()) nextErrors.model = "请输入设备型号";
    } else if (step === 2) {
      if (!form.elderlyId) nextErrors.elderlyId = "请选择老人";
      if (elderly && !parseSingaporeAddress(elderly).streetAddress) nextErrors.elderlyId = "该老人居住地址未补充，不能安装设备";
      if (!roomName) nextErrors.room = "请选择或新建安装房间";
    }
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) setStep((current) => current + 1);
  };
  const complete = () => onSave({ sn: form.sn.trim(), name: form.name.trim(), model: form.model.trim(), elderlyId: elderly?.id || form.elderlyId, room: roomName, installStatus: "已安装", onlineStatus: "在线", lastReport: "刚刚", lastActivity: "刚刚", signal: "良好", installer: form.installer.trim() || "赵亚男", installedAt: new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-") });

  return (
    <div className="drawer-layer">
      <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
      <aside className="drawer sensor-install-drawer" role="dialog" aria-modal="true">
        <header><div><h2>添加房间活动传感器</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
        <div className="drawer-body">
          <div className="install-stepper">{["录入设备", "绑定房间", "安装校验"].map((label, index) => <div className={step > index + 1 ? "done" : step === index + 1 ? "active" : ""} key={label}><i>{step > index + 1 ? "✓" : index + 1}</i><span>{label}</span></div>)}</div>
          {step === 1 ? (
            <div className="form-section">
              <h3>设备资产</h3>
              <label><span>设备 SN *</span><input value={form.sn} onChange={(event) => update("sn", event.target.value)} placeholder="扫描二维码或输入 SN"/>{errors.sn && <small className="field-error">{errors.sn}</small>}</label>
              <label><span>设备名称 *</span><input value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="例如：客厅活动感知器"/>{errors.name && <small className="field-error">{errors.name}</small>}</label>
              <div className="form-row"><label><span>设备型号 *</span><input value={form.model} onChange={(event) => update("model", event.target.value)}/>{errors.model && <small className="field-error">{errors.model}</small>}</label><label><span>安装人员</span><input value={form.installer} onChange={(event) => update("installer", event.target.value)}/></label></div>
            </div>
          ) : step === 2 ? (
            <div className="form-section">
              <h3>老人和家庭空间</h3>
              <label>
                <span>所属老人 *</span>
                <button type="button" className="elderly-picker-trigger" disabled={Boolean(initialElderlyId)} onClick={() => setPickerOpen(true)}>
                  {elderly ? <><span><b>{elderly.name}</b><small>{formatDisplayId(elderly.id)} · {elderly.project}</small></span><em>{initialElderlyId ? "已锁定" : "更换"}</em></> : <><span className="placeholder">请选择所属老人</span><em>选择</em></>}
                </button>
                {errors.elderlyId && <small className="field-error">{errors.elderlyId}</small>}
              </label>
              {elderly && <div className="selected-elderly-card"><Home size={18}/><div><b><ElderlyAddress record={elderly}/></b><small>{elderly.project} · {elderly.community}</small></div></div>}
              <label><span>安装房间 *</span><select className="select-control form-select-native" value={form.room} onChange={(event) => update("room", event.target.value)} disabled={!elderly || !elderly.rooms?.length}><option value="">请选择已定义房间</option>{elderly?.rooms?.map((room) => <option key={room}>{room}</option>)}</select>{errors.room && <small className="field-error">{errors.room}</small>}</label>
              <div className="form-tip"><ShieldCheck size={18}/><div><b>先定义空间，再绑定设备</b><p>{elderly?.rooms?.length ? "请选择老人详情页中已经定义的家庭空间。" : "该老人尚未定义家庭空间，请先返回老人详情页添加房间。"}</p></div></div>
            </div>
          ) : (
            <div className="sensor-test-section">
              <div className="install-summary"><div><span>设备</span><b>{form.name}</b><small>{form.sn} · {form.model}</small></div><div><span>安装位置</span><b>{elderly?.name} · {roomName}</b><small>{elderly && <ElderlyAddress record={elderly}/>}</small></div></div>
              <h3>安装验收</h3>
              <div className={`test-check-card ${onlinePassed ? "passed" : ""}`}><div><span><MonitorSmartphone size={18}/></span><div><b>设备在线校验</b><small>{onlinePassed ? "设备在线，信号良好" : "检查设备联网、信号和最近上报状态"}</small></div></div><button className={onlinePassed ? "secondary-button" : "primary-button"} onClick={() => setOnlinePassed(true)}>{onlinePassed ? "已通过" : "开始校验"}</button></div>
              <div className={`test-check-card ${activityPassed ? "passed" : ""}`}><div><span><Activity size={18}/></span><div><b>活动上报测试</b><small>{activityPassed ? `已收到 ${roomName} 的人体活动数据` : "请在安装房间内走动，确认后台收到活动数据"}</small></div></div><button className={activityPassed ? "secondary-button" : "primary-button"} disabled={!onlinePassed} onClick={() => setActivityPassed(true)}>{activityPassed ? "已通过" : "测试上报"}</button></div>
              <p className="sensor-scope-note">传感器只识别房间内是否有人活动，不识别具体人物或动作。</p>
            </div>
          )}
        </div>
        <footer>{step > 1 && <button className="secondary-button back-button" onClick={() => setStep((current) => current - 1)}>上一步</button>}<button className="secondary-button" onClick={onClose}>取消</button>{step < 3 ? <button className="primary-button" onClick={next}>下一步</button> : <button className="primary-button" disabled={!onlinePassed || !activityPassed} onClick={complete}>完成安装</button>}</footer>
      </aside>
      {pickerOpen && <ElderlyPickerModal records={elderlyRecords} value={form.elderlyId} onClose={() => setPickerOpen(false)} onConfirm={selectElderly}/>}
    </div>
  );
}

function SensorDetailDrawer({ sensor, elderlyRecords, canManage = true, onClose, onMove, onUnbind }) {
  const elderly = elderlyRecords.find((record) => record.id === sensor.elderlyId);
  const [editingRoom, setEditingRoom] = useState(false);
  const [confirmUnbind, setConfirmUnbind] = useState(false);
  const [room, setRoom] = useState(sensor.room || "");
  const nextRoom = room;
  return <div className="drawer-layer">
    <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
    <aside className="drawer device-detail-drawer" role="dialog" aria-modal="true">
      <header><div><h2>传感器详情</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
      <div className="drawer-body">
        <div className="device-hero sensor"><span><Activity size={24}/></span><div><h3>{sensor.name}</h3><p>{sensor.model}</p></div><StatusTag>{sensor.onlineStatus}</StatusTag></div>
        <section className="detail-section"><h3>当前安装关系</h3><div className="relation-card"><div><Home size={18}/><span><b>{elderly ? `${elderly.name} · ${sensor.room}` : "设备已解绑"}</b><small>{elderly ? <ElderlyAddress record={elderly}/> : "当前不产生新的房间活动统计"}</small></span></div><StatusTag>{sensor.installStatus}</StatusTag></div></section>
        {editingRoom && elderly && <section className="detail-section room-change-panel"><h3>更换安装房间</h3><label><span>新安装房间</span><select className="select-control form-select-native" value={room} onChange={(event) => setRoom(event.target.value)}>{elderly.rooms?.map((item) => <option key={item}>{item}</option>)}</select></label><div className="inline-actions"><button className="secondary-button" onClick={() => setEditingRoom(false)}>取消</button><button className="primary-button" disabled={!nextRoom} onClick={() => onMove(sensor.id, nextRoom)}>确认换房</button></div></section>}
        <section className="detail-section"><h3>运行与安装信息</h3><div className="info-grid"><div><span>最近上报</span><b>{sensor.lastReport}</b></div><div><span>最近活动</span><b>{sensor.lastActivity}</b></div><div><span>信号状态</span><b>{sensor.signal}</b></div><div><span>安装人员</span><b>{sensor.installer}</b></div><div className="full"><span>安装时间</span><b>{sensor.installedAt}</b></div></div></section>
      </div>
      <footer>{canManage && elderly && !editingRoom && <><button className="danger-outline-button" onClick={() => setConfirmUnbind(true)}>解除绑定</button><button className="secondary-button" onClick={() => setEditingRoom(true)}>更换房间</button></>}<button className="secondary-button" onClick={onClose}>关闭</button></footer>
    </aside>
    {confirmUnbind && <AdminConfirm title={`解除“${sensor.name}”绑定？`} description="解除后该设备不再产生新的房间活动统计；历史设备、房间和活动数据继续保留。" confirmLabel="确认解绑" onClose={() => setConfirmUnbind(false)} onConfirm={() => { onUnbind(sensor.id); setConfirmUnbind(false); }}/>}
  </div>;
}

function RoomActivityPage({ sensors, elderlyRecords }) {
  const [query, setQuery] = useState("");
  const activitySensors = sensors.filter((sensor) => sensor.elderlyId && sensor.installStatus === "已安装");
  const rows = activitySensors.filter((sensor) => {
    const elderly = elderlyRecords.find((record) => record.id === sensor.elderlyId);
    return `${elderly?.name || ""}${elderly?.id || ""}${sensor.room}${sensor.sn}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  const onlineCount = activitySensors.filter((sensor) => sensor.onlineStatus === "在线").length;
  return <><div className="page-heading"><div><h1>房间活动</h1><p>查看各房间最近检测到的人体活动时间和设备数据可信度</p></div><button className="secondary-button">导出数据</button></div><div className="activity-summary-strip"><div><span>已安装传感器</span><b>{activitySensors.length}</b></div><div><span>当前在线</span><b>{onlineCount}</b></div><div><span>涉及老人</span><b>{new Set(activitySensors.map((sensor) => sensor.elderlyId)).size}</b></div><p>房间活动仅作为生活状态线索，不识别具体人物或动作。</p></div><section className="panel management-panel"><div className="filters activity-filters"><label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="老人姓名、档案编号、房间或设备 SN"/></div></label><div className="filter-actions"><button className="primary-button"><Search size={15}/>查询</button><button className="secondary-button" onClick={() => setQuery("")}><RefreshCw size={15}/>重置</button></div></div><div className="table-toolbar"><div><span className="result-count">共 {rows.length} 条房间活动线索</span><span className="toolbar-hint">设备离线时不判断为老人无活动</span></div></div><div className="table-scroll"><table className="activity-data-table"><thead><tr><th>老人</th><th>居住地址</th><th>活动房间</th><th>最近检测时间</th><th>设备来源</th><th>数据状态</th><th>最近上报</th></tr></thead><tbody>{rows.map((sensor) => { const elderly = elderlyRecords.find((record) => record.id === sensor.elderlyId); return <tr key={sensor.id}><td><div className="stacked-cell"><b>{elderly?.name}</b><small>{formatDisplayId(elderly?.id)}</small></div></td><td>{elderly && <ElderlyAddress record={elderly}/>}</td><td><b>{sensor.room}</b></td><td>{sensor.lastActivity}</td><td><div className="stacked-cell"><b>{sensor.name}</b><small>{sensor.sn}</small></div></td><td><StatusTag>{sensor.onlineStatus === "在线" ? "数据可用" : "设备离线"}</StatusTag></td><td>{sensor.lastReport}</td></tr>; })}{!rows.length && <tr><td colSpan="7"><div className="empty-table-state">暂无符合条件的房间活动数据</div></td></tr>}</tbody></table></div><div className="pagination"><span>当前展示 {rows.length} 条数据</span></div></section></>;
}

function DataTable({ page, query }) {
  if (page === "elderly") {
    const rows = elderlyRows.filter((row) => `${row.name}${row.id}${row.project}`.includes(query.trim()));
    return <table><thead><tr><th>老人姓名</th><th>所属项目 / 社区</th><th>年龄</th><th>绑定子女</th><th>房间活动传感器</th><th className="sticky-right">操作</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><button className="name-link">{row.name}</button></td><td>{row.project}</td><td>{row.age} 岁</td><td>{row.family}</td><td><StatusTag>{row.device}</StatusTag></td><td className="sticky-right"><button className="table-action">详情</button><button className="table-action">编辑</button><button className="more"><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table>;
  }
  const headers = headersByPage[page] || ["名称", "关联对象", "类型", "当前状态", "负责人", "更新时间"];
  const source = genericRows[page] || [
    ["陈美玲家庭关系", "陈美玲", "子女绑定", "已通过", "运营一组", "今天 10:26"],
    ["黄国强紧急联系人", "黄国强", "联系人", "待补充", "运营二组", "昨天 17:40"],
    ["李玉珍服务标签", "李玉珍", "运营标签", "正常", "运营一组", "07-14 15:28"],
  ];
  const rows = source.filter(row => row.join("").includes(query.trim()));
  return <table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}<th className="sticky-right">操作</th></tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{j === 0 ? <button className="name-link">{cell}</button> : /状态|在线|已|待|草稿|服务中|需关注/.test(String(cell)) ? <StatusTag>{cell}</StatusTag> : cell}</td>)}<td className="sticky-right"><button className="table-action">详情</button><button className="table-action">编辑</button></td></tr>)}</tbody></table>;
}

function formatServiceAssistanceTime(value) {
  if (!value) return "—";
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value) ? `${value.replace(" ", "T")}:00+08:00` : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

const serviceAssistanceEventCopy = {
  service_phone_viewed: "查看了服务商号码（仅查看号码，未发起拨号）",
  service_call_started: "发起拨号（不代表已接通或已约好）",
  family_help_inquiry_sent: "家人询问老人是否需要帮忙联系",
  elder_appointment_confirmed: "老人答复：已经约好",
  elder_family_help_requested: "老人答复：没约好，请家人帮忙",
  elder_service_no_longer_needed: "老人答复：暂时不需要此服务",
  family_help_requested: "发起请家人帮忙",
  family_help_reminded: "再次提醒家人处理",
  family_help_claimed: "家人开始处理",
  family_help_expired: "超过 48 小时未处理，记录已失效",
  family_service_contact_started: "家人开始联系服务商",
};

function getServiceAssistanceRecordType(record) {
  return isFamilyAssistanceRecord(record) ? "请家人帮忙" : "联系动态";
}

function getServiceAssistanceStatus(record) {
  const normalized = normalizeServiceAssistanceRecord(record);
  if (["expired", "cancelled"].includes(normalized.status)) return "已失效";
  if (normalized.status === "handled" || ["appointment_confirmed", "service_no_longer_needed"].includes(normalized.workflowStage) || ["appointment_confirmed", "service_no_longer_needed"].includes(normalized.appointmentOutcome)) return "已处理";
  if (normalized.status === "handling") return "处理中";
  if (normalized.status === "pending" && (normalized.familyContactResult === "not_appointed" || normalized.familyContactAttempts?.some((attempt) => attempt.result === "not_appointed"))) return "处理中";
  return "待处理";
}

function getServiceAssistanceSource(record) {
  const source = record.source || record.contactSource || record.contactStartedBy?.type || record.familyHelpRequestedBy?.type;
  if (source === "elder") return "老人端";
  if (source === "child") return "子女端";
  if (source === "system") return "系统";
  return source || "来源未记录";
}

function getServiceAssistanceTime(record) {
  return isFamilyAssistanceRecord(record)
    ? record.familyHelpRequestedAt || record.requestedAt || record.contactStartedAt || ""
    : record.contactStartedAt || record.requestedAt || "";
}

function getServiceAssistanceServiceName(record) {
  return record.service?.itemName || record.service?.name || "服务名称未记录";
}

function getServiceAssistanceHandler(record) {
  const actor = record.familyContactBy || record.lastFamilyContactBy || (record.handledBy ? { name: record.handledBy, id: record.claimedById } : null);
  if (!actor) return "—";
  return actor.name || "身份未记录";
}

function getServiceAssistanceResult(record) {
  if (record.resultSummary) return record.resultSummary;
  if (record.familyContactResult === "not_appointed") return "未约好，协助仍在处理中";
  if (record.familyContactStatus === "contacting") return "家人正在联系服务商";
  if (record.appointmentOutcome === "appointment_confirmed") return "老人确认已经约好";
  if (record.appointmentOutcome === "family_help_requested") return "老人已请家人帮忙";
  if (record.appointmentOutcome === "service_no_longer_needed") return "老人表示暂时不需要服务";
  if (record.phoneActionType === "phone_viewed") return "仅查看服务商号码，联系结果待确认";
  if (record.phoneActionType === "call_started") return "已发起拨号，联系结果待确认";
  return "—";
}

function getServiceAssistanceEventDescription(event) {
  const demoLabel = event.demoBaseline ? "（演示）" : "";
  if (event.type === "family_service_contact_result_submitted") {
    return (event.payload?.result === "appointment_confirmed" ? "家人反馈：已约好" : "家人反馈：未约好，继续处理中") + demoLabel;
  }
  return (serviceAssistanceEventCopy[event.type] || event.type) + demoLabel;
}

function getServiceAssistanceActor(event) {
  const type = event.actorType === "child" ? "家人" : event.actorType === "elder" ? "老人" : event.actorType === "system" ? "系统" : "操作人";
  return event.actorName || type;
}

function getServiceAssistanceTitle(record, elderlyName) {
  const serviceName = getServiceAssistanceServiceName(record);
  return getServiceAssistanceRecordType(record) === "请家人帮忙"
    ? `${elderlyName}请家人协助联系「${serviceName}」`
    : `${elderlyName}联系「${serviceName}」`;
}

const serviceRecordAcceptanceFixtures = {
  answeredNotEligible: {
    id: "SERVICE-ACCEPTANCE-ANSWERED-001", projectId: "PRJ-001",
    elder: { id: "SG-E-000128", name: "陈美玲" },
    service: { id: "srv-electric-1", name: "电力维修和安装", categoryName: "电力维修", itemId: "srv-electric-1-item-lighting", itemName: "灯具与开关检查" },
    provider: { name: "社区安心电工服务站", phone: "+65 6123 8801" }, source: "elder",
    contactStartedAt: "2026-11-23T09:10:00+08:00", phoneActionType: "call_started", appointmentOutcome: "appointment_confirmed", status: "handled",
    resultSummary: "老人答复已经约好，尚未确认家人处理完成",
    workflowEvents: [
      { id: "SERVICE-EVENT-ACCEPTANCE-ANSWERED-01", type: "service_call_started", actorType: "elder", actorId: "SG-E-000128", actorName: "陈美玲", createdAt: "2026-11-23T09:10:00+08:00" },
      { id: "SERVICE-EVENT-ACCEPTANCE-ANSWERED-02", type: "elder_appointment_confirmed", actorType: "elder", actorId: "SG-E-000128", actorName: "陈美玲", createdAt: "2026-11-23T09:18:00+08:00" },
    ],
  },
  pendingReview: {
    id: "SERVICE-ACCEPTANCE-PENDING-REVIEW-001", projectId: "PRJ-001",
    elder: { id: "SG-E-000128", name: "陈美玲" },
    service: { id: "srv-electric-1", name: "电力维修和安装", categoryName: "电力维修", itemId: "srv-electric-1-item-lighting", itemName: "灯具与开关检查" },
    provider: { name: "社区安心电工服务站", phone: "+65 6123 8801" }, source: "elder",
    requestedAt: "2026-11-23T09:20:00+08:00", familyHelpRequestedAt: "2026-11-23T09:20:00+08:00",
    familyHelpRequestedBy: { type: "elder", id: "SG-E-000128", name: "陈美玲" }, familyContactBy: { id: "RU-00031", name: "陈伟强" },
    familyContactResult: "appointment_confirmed", status: "handled", familyHandlingStatus: "completed", handlingCompletedBy: "陈伟强", handlingCompletedAt: "2026-11-23T10:15:00+08:00",
    resultSummary: "家人已确认协助处理完成，等待老人评价",
    workflowEvents: [
      { id: "SERVICE-EVENT-ACCEPTANCE-PENDING-01", type: "family_help_requested", actorType: "elder", actorId: "SG-E-000128", actorName: "陈美玲", createdAt: "2026-11-23T09:20:00+08:00" },
      { id: "SERVICE-EVENT-ACCEPTANCE-PENDING-02", type: "family_help_claimed", actorType: "child", actorId: "RU-00031", actorName: "陈伟强", createdAt: "2026-11-23T09:32:00+08:00" },
      { id: "SERVICE-EVENT-ACCEPTANCE-PENDING-03", type: "family_service_contact_result_submitted", actorType: "child", actorId: "RU-00031", actorName: "陈伟强", createdAt: "2026-11-23T10:05:00+08:00", payload: { result: "appointment_confirmed" } },
    ],
  },
  reviewed: {
    id: "SERVICE-ACCEPTANCE-REVIEWED-001", projectId: "PRJ-001",
    elder: { id: "SG-E-000128", name: "陈美玲" },
    service: { id: "srv-electric-1", name: "电力维修和安装", categoryName: "电力维修", itemId: "srv-electric-1-item-lighting", itemName: "灯具与开关检查" },
    provider: { name: "社区安心电工服务站", phone: "+65 6123 8801" }, source: "elder",
    requestedAt: "2026-11-22T14:00:00+08:00", familyHelpRequestedAt: "2026-11-22T14:00:00+08:00",
    familyHelpRequestedBy: { type: "elder", id: "SG-E-000128", name: "陈美玲" }, familyContactBy: { id: "RU-00031", name: "陈伟强" },
    familyContactResult: "appointment_confirmed", status: "handled", familyHandlingStatus: "completed", handlingCompletedBy: "陈伟强", handlingCompletedAt: "2026-11-22T16:30:00+08:00",
    resultSummary: "家人已确认协助处理完成，老人已评价",
    review: { rating: 5, text: "师傅很耐心，问题已经处理好了。", elderId: "SG-E-000128", submittedAt: "2026-11-22T17:05:00+08:00", edited: false },
    workflowEvents: [
      { id: "SERVICE-EVENT-ACCEPTANCE-REVIEWED-01", type: "family_help_requested", actorType: "elder", actorId: "SG-E-000128", actorName: "陈美玲", createdAt: "2026-11-22T14:00:00+08:00" },
      { id: "SERVICE-EVENT-ACCEPTANCE-REVIEWED-02", type: "family_help_claimed", actorType: "child", actorId: "RU-00031", actorName: "陈伟强", createdAt: "2026-11-22T14:18:00+08:00" },
      { id: "SERVICE-EVENT-ACCEPTANCE-REVIEWED-03", type: "family_service_contact_result_submitted", actorType: "child", actorId: "RU-00031", actorName: "陈伟强", createdAt: "2026-11-22T16:20:00+08:00", payload: { result: "appointment_confirmed" } },
    ],
  },
};

function getServiceCoverageLabel(service, projects) {
  if (service.coverageMode === "all") return "全部社区";
  const names = (service.coverageCommunityIds || []).map((id) => projects.find((project) => project.id === id)?.name || "社区未设置");
  return names.length ? names.join("、") : "未配置社区";
}

function ServiceAssistanceRecordPage({ records, elderlyRecords, projects, communityName, showCommunity = false, onOpen }) {
  const initialFilters = { query: "", community: "全部社区", type: "全部类型", status: "全部状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const rows = records.map((record) => {
    const normalized = normalizeServiceAssistanceRecord(record);
    const elderly = elderlyRecords.find((item) => item.id === normalized.elder?.id);
    const elderlyName = elderly?.name || normalized.elder?.name || "老人档案已移除";
    return { ...normalized, assistanceType: getServiceAssistanceRecordType(normalized), assistanceStatus: getServiceAssistanceStatus(normalized), initiatedAt: getServiceAssistanceTime(normalized), elderly, elderlyName, assistanceTitle: getServiceAssistanceTitle(normalized, elderlyName), community: projects.find((project) => project.id === normalized.projectId) };
  }).filter((record) => {
    const keyword = filters.query.trim().toLowerCase();
    const matchesKeyword = !keyword || [record.id, record.assistanceTitle, record.elderlyName, record.community?.name, getServiceAssistanceServiceName(record), record.provider?.name, record.provider?.phone, getServiceAssistanceHandler(record), getServiceAssistanceResult(record)].some((value) => `${value || ""}`.toLowerCase().includes(keyword));
    const matchesCommunity = !showCommunity || filters.community === "全部社区" || record.projectId === filters.community;
    return matchesKeyword && matchesCommunity && (filters.type === "全部类型" || record.assistanceType === filters.type) && (filters.status === "全部状态" || record.assistanceStatus === filters.status);
  }).sort((a, b) => b.initiatedAt.localeCompare(a.initiatedAt));
  const reset = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
  };
  return (
    <>
      <div className="page-heading"><div><h1>服务记录</h1><p>{showCommunity ? "查看全部社区的联系动态与请家人帮忙记录" : `查看${communityName}的联系动态与请家人帮忙记录`}</p></div></div>
      <section className="panel management-panel service-assistance-panel">
          <div className="filters service-booking-filters">
            <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="老人、服务、服务商、处理家人或处理结果"/></div></label>
            {showCommunity && <label><span>所属社区</span><select className="select-control filter-select" value={draftFilters.community} onChange={(event) => setDraftFilters((current) => ({ ...current, community: event.target.value }))}><option value="全部社区">全部社区</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>}
            <label><span>记录类型</span><select className="select-control filter-select" value={draftFilters.type} onChange={(event) => setDraftFilters((current) => ({ ...current, type: event.target.value }))}><option>全部类型</option><option>联系动态</option><option>请家人帮忙</option></select></label>
            <label><span>当前状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}><option>全部状态</option><option>待处理</option><option>处理中</option><option>已处理</option><option>已失效</option></select></label>
            <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div>
          </div>
          <div className="table-scroll">
            <table className="service-booking-table service-assistance-record-table">
              <thead><tr><th>记录类型</th><th>老人</th>{showCommunity && <th>所属社区</th>}<th>服务 / 服务商</th><th>来源 / 动作</th><th>发生时间</th><th>当前状态</th><th>当前处理人</th><th>最新结果</th><th className="sticky-right">操作</th></tr></thead>
              <tbody>
                {rows.map((record) => <tr key={record.id}><td><StatusTag>{record.assistanceType}</StatusTag></td><td className="service-assistance-elderly"><b>{record.elderlyName}</b></td>{showCommunity && <td className="service-assistance-community"><b>{record.community?.name || "未归属社区"}</b></td>}<td className="service-assistance-title"><button className="service-booking-name" aria-label={`${record.assistanceTitle}，查看详情`} onClick={() => onOpen(record)}><b>{getServiceAssistanceServiceName(record)}</b><small>{record.provider?.name || "服务商未记录"}</small></button></td><td><div className="stacked-cell"><b>{getServiceAssistanceSource(record)}</b><small>{record.phoneActionType === "phone_viewed" ? "查看号码" : record.phoneActionType === "call_started" ? "发起拨号" : record.requestReason || "流程记录"}</small></div></td><td>{formatServiceAssistanceTime(record.initiatedAt)}</td><td><StatusTag>{record.assistanceStatus}</StatusTag></td><td><span>{getServiceAssistanceHandler(record)}</span></td><td className="service-assistance-result"><span title={getServiceAssistanceResult(record)}>{getServiceAssistanceResult(record)}</span></td><td className="sticky-right"><button className="table-action" onClick={() => onOpen(record)}>详情</button></td></tr>)}
                {!rows.length && <tr><td colSpan={showCommunity ? 10 : 9}><div className="empty-table-state"><b>{showCommunity ? "暂无符合条件的全平台服务记录" : `暂无${communityName}符合条件的服务记录`}</b><span>请调整筛选条件。</span></div></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="pagination"><span>当前展示 {rows.length} 条数据</span></div>
        </section>
    </>
  );
}

function ServiceCatalogPage({ catalog, projects, reviewSummaries, categoryEnabled, categories, onToggleCategories, onCreateCategory, onEditCategory, onToggleCategory, onDeleteCategory, onCreate, onView, onEdit, onToggleService }) {
  const initialFilters = { query: "", status: "全部状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [selectedCategoryCode, setSelectedCategoryCode] = useState("全部分类");
  const sortedCatalog = catalog.slice().sort((a, b) => Number(a.displayOrder || 999) - Number(b.displayOrder || 999) || a.name.localeCompare(b.name));
  const categoryNameByCode = Object.fromEntries(categories.map((category) => [category.code, category.name]));
  useEffect(() => {
    if (!categoryEnabled || (selectedCategoryCode !== "全部分类" && !categories.some((category) => category.code === selectedCategoryCode))) setSelectedCategoryCode("全部分类");
  }, [categoryEnabled, categories, selectedCategoryCode]);
  const visibleCatalog = sortedCatalog.filter((service) => {
    const keyword = filters.query.trim().toLowerCase();
    const itemKeywords = (service.serviceItems || []).flatMap((item) => [item.name, item.content, item.priceText]);
    const matchesKeyword = !keyword || [service.name, service.description, service.provider, service.providerPhone, service.businessHours, categoryNameByCode[service.categoryId] || service.category, ...itemKeywords]
      .some((value) => `${value || ""}`.toLowerCase().includes(keyword));
    return matchesKeyword
      && (filters.status === "全部状态" || service.status === filters.status)
      && (!categoryEnabled || selectedCategoryCode === "全部分类" || service.categoryId === selectedCategoryCode);
  });
  const reset = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
  };
  return <>
    <div className="page-heading"><div><h1>服务目录</h1><p>维护老人可查看的服务内容与服务范围</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/>新增服务</button></div>
    <section className="panel service-catalog-category-settings">
      <label className="admin-switch-field"><input type="checkbox" checked={categoryEnabled} onChange={(event) => onToggleCategories(event.target.checked)}/><span><b className="admin-field-label">启用服务分类<AdminTooltip label="查看服务分类展示规则" content={categoryEnabled ? "开启后，三端按已启用分类展示关联服务，未分类服务不进入分类入口。" : "关闭后，三端不展示分类入口、标签或导航，服务直接展示。"}/></b></span><StatusTag>{categoryEnabled ? "已开启" : "已关闭"}</StatusTag></label>
    </section>
    <div className={`service-catalog-workspace ${categoryEnabled ? "role-management-grid with-categories" : "without-categories"}`}>
    {categoryEnabled && <ServiceCategoryPanel categories={categories} selectedCategoryCode={selectedCategoryCode} onSelect={setSelectedCategoryCode} onCreate={onCreateCategory} onEdit={onEditCategory} onToggle={onToggleCategory} onDelete={onDeleteCategory}/>}
    <section className={`panel management-panel service-catalog-panel ${categoryEnabled ? "role-detail-panel" : ""}`}>
      <div className="filters service-catalog-filters">
        <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="服务名称、服务内容、服务商或电话"/></div></label>
        <label><span>服务状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}><option>全部状态</option><option>启用</option><option>停用</option></select></label>
        <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div>
      </div>
      <div className="table-scroll"><table className="service-catalog-table"><thead><tr><th>服务名称</th>{categoryEnabled && <th>服务分类</th>}<th>服务内容与参考价格</th><th>服务商</th><th>服务范围</th><th>状态</th><th>评价</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {visibleCatalog.map((service) => { const summary = reviewSummaries[service.id]; return <tr key={service.id}><td><button className="service-catalog-name" onClick={() => onView(service)}><img src={service.coverImage} alt=""/><span><b>{service.name}</b><small>{service.serviceItems?.length || 0} 条服务内容</small></span></button></td>{categoryEnabled && <td>{categoryNameByCode[service.categoryId] || <span className="muted-value">未分类</span>}</td>}<td className="service-items-cell"><div className="service-item-summary">{(service.serviceItems || []).map((item) => <div key={item.id}><b>{item.name}</b><strong>{item.priceText || "待确认"}</strong></div>)}</div></td><td><div className="stacked-cell"><b>{service.provider}</b><small>{service.providerPhone}</small></div></td><td>{getServiceCoverageLabel(service, projects)}</td><td><StatusTag>{service.status}</StatusTag></td><td>{summary?.count > 0 ? <div className="service-review-summary"><b>★ {summary.average.toFixed(1)}</b><small>{summary.count} 条评价</small></div> : <span className="muted-value">暂无评价</span>}</td><td className="sticky-right"><button className="table-action" onClick={() => onView(service)}>详情</button><button className="table-action" onClick={() => onEdit(service)}>编辑</button><button className={`table-action ${service.status === "启用" ? "danger-text" : ""}`} onClick={() => onToggleService(service.id)}>{service.status === "启用" ? "停用" : "启用"}</button></td></tr>; })}
        {!visibleCatalog.length && <tr><td colSpan={categoryEnabled ? 8 : 7}><div className="empty-table-state">暂无符合条件的服务</div></td></tr>}
      </tbody></table></div><div className="pagination"><span>当前展示 {visibleCatalog.length} 条数据</span></div>
    </section>
    </div>
  </>;
}

function ServiceCategoryPanel({ categories, selectedCategoryCode, onSelect, onCreate, onEdit, onToggle, onDelete }) {
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuTriggerRefs = useRef(new Map());
  const rows = categories.slice().sort((a, b) => a.displayOrder - b.displayOrder || a.code.localeCompare(b.code));
  const closeMenu = (restoreFocus = false) => {
    const closingId = openMenuId;
    setOpenMenuId(null);
    if (restoreFocus && closingId) requestAnimationFrame(() => menuTriggerRefs.current.get(closingId)?.focus());
  };
  useEffect(() => {
    if (!openMenuId) return undefined;
    const handlePointerDown = (event) => {
      if (!event.target.closest(".service-category-more-wrap")) closeMenu(true);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);
  return <>
    <section className="panel role-list-panel service-category-panel">
      <header className="panel-title service-category-panel-header"><h3>服务分类</h3><button type="button" className="icon-button service-category-add-button" aria-label="新增分类" onClick={onCreate}><Plus size={16}/></button></header>
      <div className="role-list service-category-list">
        <button type="button" className={`service-category-all ${selectedCategoryCode === "全部分类" ? "active" : ""}`} aria-pressed={selectedCategoryCode === "全部分类"} onClick={() => onSelect("全部分类")}><b>全部服务</b></button>
        {rows.map((category) => <article key={category.id} className={`service-category-item ${selectedCategoryCode === category.code ? "active" : ""}`}>
          <button type="button" className="service-category-item-main" aria-pressed={selectedCategoryCode === category.code} onClick={() => onSelect(category.code)}><b>{category.name}</b></button>
          <span className={`service-category-status ${category.status === "启用" ? "is-enabled" : "is-disabled"}`}>{category.status}</span>
          <div className="service-category-more-wrap">
            <button ref={(node) => { if (node) menuTriggerRefs.current.set(category.id, node); else menuTriggerRefs.current.delete(category.id); }} type="button" className="service-category-more-button" aria-label={`${category.name}更多操作`} aria-haspopup="menu" aria-expanded={openMenuId === category.id} onClick={(event) => { event.stopPropagation(); setOpenMenuId((current) => current === category.id ? null : category.id); }}><MoreHorizontal size={16}/></button>
            {openMenuId === category.id && <div className="service-category-action-menu" role="menu" aria-label={`${category.name}操作菜单`} onClick={(event) => event.stopPropagation()}>
              <button type="button" role="menuitem" onClick={() => { closeMenu(); onEdit(category); }}>编辑</button>
              <button type="button" role="menuitem" className={category.status === "启用" ? "danger-text" : ""} onClick={() => { closeMenu(); category.status === "启用" ? setConfirmTarget(category) : onToggle(category.id); }}>{category.status === "启用" ? "停用" : "启用"}</button>
              <button type="button" role="menuitem" className="danger-text" onClick={() => { closeMenu(); setDeleteTarget(category); }}>删除</button>
            </div>}
          </div>
        </article>)}
        {!rows.length && <div className="empty-table-state">暂无服务分类</div>}
      </div>
    </section>
    {confirmTarget && <AdminConfirm title={`停用“${confirmTarget.name}”？`} description="停用后，该分类及其中的服务将不再出现在三端的新服务入口中；历史联系与协助记录继续保留分类快照。" confirmLabel="确认停用" onClose={() => setConfirmTarget(null)} onConfirm={() => { onToggle(confirmTarget.id); setConfirmTarget(null); }}/>}
    {deleteTarget && <AdminConfirm title={`删除“${deleteTarget.name}”？`} description="删除后，已关联服务将变为未分类，服务本身和历史记录快照不会被删除。" confirmLabel="确认删除" danger onClose={() => setDeleteTarget(null)} onConfirm={() => { onDelete(deleteTarget.id); setDeleteTarget(null); }}/>}
  </>;
}

function ServiceCategoryModal({ record, categories, onClose, onSave }) {
  const [name, setName] = useState(record?.name || "");
  const [error, setError] = useState("");
  const save = () => {
    const normalizedName = name.trim();
    if (!normalizedName) { setError("请输入分类名称"); return; }
    if (categories.some((category) => category.id !== record?.id && category.name.trim().toLowerCase() === normalizedName.toLowerCase())) { setError("已存在同名分类"); return; }
    onSave(record ? { ...record, name: normalizedName } : { name: normalizedName });
  };
  return <AdminModal title={record ? "编辑分类" : "新增分类"} ariaLabel={record ? "编辑服务分类" : "新增服务分类"} className="activity-category-modal-layer service-category-modal-layer" onClose={onClose} footer={<><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={save}>保存</button></>}><div className="activity-category-modal-body service-category-modal-body"><label><span>分类名称 *</span><input autoFocus maxLength="30" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") save(); }} placeholder="请输入分类名称"/>{error && <small className="field-error">{error}</small>}</label></div></AdminModal>;
}

function ServiceCatalogPanel({ services, onCreate, onEdit, onToggle }) {
  const [draftFilters, setDraftFilters] = useState({ query: "", status: "全部状态" });
  const [filters, setFilters] = useState({ query: "", status: "全部状态" });
  const rows = services.filter((service) => {
    const keyword = filters.query.trim().toLowerCase();
    return (!keyword || [service.name, service.category, service.provider].some((value) => value.toLowerCase().includes(keyword)))
      && (filters.status === "全部状态" || service.status === filters.status);
  });
  return <section className="panel management-panel service-catalog-panel">
    <div className="filters service-catalog-filters">
      <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="服务名称、分类或服务机构"/></div></label>
      <label><span>服务状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}><option>全部状态</option><option>启用</option><option>停用</option></select></label>
      <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={() => { setDraftFilters({ query: "", status: "全部状态" }); setFilters({ query: "", status: "全部状态" }); }}><RefreshCw size={15}/>重置</button></div>
    </div>
    <div className="table-toolbar"><div><span className="result-count">共 {rows.length} 项服务</span><span className="toolbar-hint">启用后将在老人中控屏展示，并允许直接拨打供应商咨询电话</span></div><button className="icon-button" title="刷新"><RefreshCw size={16}/></button></div>
    <div className="table-scroll"><table className="service-catalog-table"><thead><tr><th>服务名称 / 编号</th><th>服务分类</th><th>服务机构</th><th>咨询电话</th><th>状态</th><th>更新时间</th><th className="sticky-right">操作</th></tr></thead><tbody>
      {rows.map((service) => <tr key={service.id}><td><button className="service-booking-name" onClick={() => onEdit(service)}><b>{service.name}</b><small>{service.id}</small></button></td><td>{service.category}</td><td>{service.provider}</td><td>{service.providerPhone}</td><td><StatusTag>{service.status}</StatusTag></td><td>{service.updatedAt}</td><td className="sticky-right"><button className="table-action" onClick={() => onEdit(service)}>编辑</button><button className={`table-action ${service.status === "启用" ? "danger-text" : ""}`} onClick={() => onToggle(service.id)}>{service.status === "启用" ? "停用" : "启用"}</button></td></tr>)}
      {!rows.length && <tr><td colSpan="7"><div className="empty-table-state">暂无符合条件的服务</div></td></tr>}
    </tbody></table></div>
    <div className="pagination"><span>当前展示 {rows.length} 条数据</span><button className="secondary-button service-empty-create" onClick={onCreate}><Plus size={15}/>新增服务</button></div>
  </section>;
}

function ServiceCatalogDrawer({ record, projects, categoryEnabled, categories, onClose, onSave }) {
  const [form, setForm] = useState(() => {
    const serviceItems = record?.serviceItems?.length
      ? record.serviceItems.map((item) => ({ ...item }))
      : [{ id: `service-item-${Date.now()}-1`, name: "", content: "", priceText: "" }];
    return record
      ? { ...record, serviceItems, detailImage: record.detailImages?.[0] || "" }
      : { name: "", categoryId: null, provider: "", providerPhone: "", businessHours: "", coverageMode: "specified", coverageCommunityIds: [], description: "", serviceItems, precautions: "", coverImage: "", detailImage: "" };
  });
  const [errors, setErrors] = useState({});
  const update = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: "" })); };
  const updateServiceItem = (index, key, value) => {
    setForm((current) => ({ ...current, serviceItems: current.serviceItems.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item) }));
    setErrors((current) => ({ ...current, serviceItems: (current.serviceItems || []).map((itemError, itemIndex) => itemIndex === index ? { ...itemError, [key]: "" } : itemError) }));
  };
  const addServiceItem = () => setForm((current) => ({ ...current, serviceItems: [...current.serviceItems, { id: `service-item-${Date.now()}-${current.serviceItems.length + 1}`, name: "", content: "", priceText: "" }] }));
  const removeServiceItem = (index) => {
    setForm((current) => ({ ...current, serviceItems: current.serviceItems.filter((_, itemIndex) => itemIndex !== index) }));
    setErrors((current) => ({ ...current, serviceItems: (current.serviceItems || []).filter((_, itemIndex) => itemIndex !== index) }));
  };
  const chooseImage = (field, file) => {
    if (!file) return;
    const supportedTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!supportedTypes.includes(file.type)) { setErrors((current) => ({ ...current, [field]: "仅支持 PNG、JPG、WebP 或 SVG 图片" })); return; }
    if (file.size > 3 * 1024 * 1024) { setErrors((current) => ({ ...current, [field]: "图片大小不能超过 3MB" })); return; }
    const reader = new FileReader();
    reader.onload = () => update(field, String(reader.result || ""));
    reader.onerror = () => setErrors((current) => ({ ...current, [field]: "图片读取失败，请重新上传" }));
    reader.readAsDataURL(file);
  };
  const save = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "请输入服务名称";
    if (categoryEnabled && !form.categoryId) nextErrors.categoryId = "请选择服务分类";
    if (!form.provider.trim()) nextErrors.provider = "请输入服务机构";
    if (!form.providerPhone.trim()) nextErrors.providerPhone = "请输入咨询电话";
    if (!form.description.trim()) nextErrors.description = "请输入服务介绍";
    const itemErrors = form.serviceItems.map((item) => ({
      name: item.name.trim() ? "" : "请输入内容名称",
      content: item.content.trim() ? "" : "请输入服务内容",
      priceText: item.priceText.trim() ? "" : "请输入对应的参考价格",
    }));
    if (itemErrors.some((item) => item.name || item.content || item.priceText)) nextErrors.serviceItems = itemErrors;
    if (!form.precautions.trim()) nextErrors.precautions = "请输入注意事项";
    if (form.coverageMode === "specified" && !form.coverageCommunityIds?.length) nextErrors.coverageCommunityIds = "请至少选择一个社区";
    if (!form.coverImage) nextErrors.coverImage = "请上传封面图";
    if (!form.detailImage) nextErrors.detailImage = "请上传服务详情长图";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const { detailImage, ...nextForm } = form;
    const serviceItems = form.serviceItems.map((item, index) => normalizeServiceItem({ ...item, name: item.name.trim(), content: item.content.trim(), priceText: item.priceText.trim() }, form.id, index));
    onSave({ ...nextForm, name: form.name.trim(), provider: form.provider.trim(), providerPhone: form.providerPhone.trim(), description: form.description.trim(), serviceItems, precautions: form.precautions.trim(), detailImages: detailImage ? [detailImage, ...(record?.detailImages || []).slice(1)] : [] });
  };
  const imageUpload = (assetLabel, field, value, previewRatio) => <div className="single-image-form-item"><span>{assetLabel}</span><SingleImageUpload value={value} alt={`${assetLabel}预览`} accept="image/png,image/jpeg,image/webp,image/svg+xml" hint="支持 PNG、JPG、WebP、SVG，大小不超过 3MB" error={errors[field]} assetLabel={assetLabel} previewRatio={previewRatio} onFileSelect={(file) => chooseImage(field, file)} onRemove={() => update(field, "")}/></div>;
  return <AdminDrawer title={record ? "编辑服务" : "新增服务"} ariaLabel={record ? "编辑服务" : "新增服务"} className="service-catalog-drawer" onClose={onClose} footer={<><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={save}>保存服务</button></>}>
    <div className="form-section"><h3>基础信息</h3><label><span>服务名称 *</span><input value={form.name} onChange={(event) => update("name", event.target.value)}/>{errors.name && <small className="field-error">{errors.name}</small>}</label>{categoryEnabled && <label><span>服务分类 *</span><select className="select-control form-select-native" value={form.categoryId || ""} onChange={(event) => update("categoryId", event.target.value)}><option value="">请选择分类</option>{categories.filter((category) => category.status === "启用" || category.code === form.categoryId).sort((a, b) => a.displayOrder - b.displayOrder).map((category) => <option key={category.id} value={category.code}>{category.name}{category.status !== "启用" ? "（已停用）" : ""}</option>)}</select>{errors.categoryId && <small className="field-error">{errors.categoryId}</small>}</label>}<div className="form-row"><label><span>服务商 *</span><input value={form.provider} onChange={(event) => update("provider", event.target.value)}/>{errors.provider && <small className="field-error">{errors.provider}</small>}</label><label><span>电话 *</span><input value={form.providerPhone} onChange={(event) => update("providerPhone", event.target.value)}/>{errors.providerPhone && <small className="field-error">{errors.providerPhone}</small>}</label></div><label><span>营业时间</span><input value={form.businessHours} onChange={(event) => update("businessHours", event.target.value)}/></label></div>
    <div className="form-section"><h3>服务范围</h3><CommunityScopeField mode={form.coverageMode} selectedIds={form.coverageCommunityIds} communities={projects} onModeChange={(value) => update("coverageMode", value)} onSelectedIdsChange={(ids) => update("coverageCommunityIds", ids)} error={errors.coverageCommunityIds}/></div>
    <div className="form-section"><h3>服务介绍</h3><label><span>介绍摘要 *</span><textarea rows="3" value={form.description} onChange={(event) => update("description", event.target.value)}/>{errors.description && <small className="field-error">{errors.description}</small>}</label><label><span>注意事项 *</span><textarea rows="5" value={form.precautions} onChange={(event) => update("precautions", event.target.value)}/>{errors.precautions && <small className="field-error">{errors.precautions}</small>}</label></div>
    <div className="form-section service-items-form"><div className="form-section-heading"><div><h3 className="admin-field-label">服务内容与价格<AdminTooltip label="查看服务内容与价格规则" content="每条服务内容对应一条参考价格，价格按原文展示。"/></h3></div><button type="button" className="secondary-button" onClick={addServiceItem}><Plus size={15}/>添加内容</button></div><div className="service-items-editor">{form.serviceItems.map((item, index) => <section key={item.id} className="service-item-editor"><header><b>服务内容 {index + 1}</b><button type="button" className="table-action danger-text" disabled={form.serviceItems.length === 1} onClick={() => removeServiceItem(index)}><Trash2 size={14}/>删除</button></header><label><span>内容名称 *</span><input value={item.name} onChange={(event) => updateServiceItem(index, "name", event.target.value)} placeholder="例如：灯具与开关检查"/>{errors.serviceItems?.[index]?.name && <small className="field-error">{errors.serviceItems[index].name}</small>}</label><label><span>服务内容 *</span><textarea rows="3" value={item.content} onChange={(event) => updateServiceItem(index, "content", event.target.value)} placeholder="说明该项服务的具体内容"/>{errors.serviceItems?.[index]?.content && <small className="field-error">{errors.serviceItems[index].content}</small>}</label><label><span className="admin-field-label">参考价格 *<AdminTooltip label={`查看第 ${index + 1} 条参考价格规则`} content="仅用于展示，支持固定价或价格区间，不参与交易计算。"/></span><input value={item.priceText} onChange={(event) => updateServiceItem(index, "priceText", event.target.value)} placeholder="例如：S$35–90"/>{errors.serviceItems?.[index]?.priceText && <small className="field-error">{errors.serviceItems[index].priceText}</small>}</label></section>)}</div></div>
    <div className="form-section"><h3>服务图片</h3>{imageUpload("封面图（目录 / 详情头部）", "coverImage", form.coverImage, "landscape")}{imageUpload("服务详情长图", "detailImage", form.detailImage, "natural")}</div>
  </AdminDrawer>;
}

function ServiceCatalogDetailDrawer({ record, projects, reviewSummary, onClose, onEdit }) {
  const [activeTab, setActiveTab] = useState("detail");
  useEffect(() => setActiveTab("detail"), [record.id]);
  return <AdminDrawer title="服务详情" ariaLabel="服务详情" className="service-catalog-detail-drawer" onClose={onClose} footer={<><button className="secondary-button" onClick={onClose}>关闭</button><button className="primary-button" onClick={onEdit}>编辑服务</button></>}>
    <img className="service-detail-hero" src={record.coverImage} alt={`${record.name}封面图`}/>
    <section className="detail-section service-detail-summary"><h3>{record.name}</h3><p>{record.description}</p></section>
    <div className="service-module-tabs service-detail-tabs" role="tablist" aria-label="服务详情视图"><button type="button" role="tab" aria-selected={activeTab === "detail"} className={activeTab === "detail" ? "active" : ""} onClick={() => setActiveTab("detail")}>服务详情</button><button type="button" role="tab" aria-selected={activeTab === "reviews"} className={activeTab === "reviews" ? "active" : ""} onClick={() => setActiveTab("reviews")}>服务评价 {reviewSummary?.count > 0 && <small>{reviewSummary.count}</small>}</button></div>
    {activeTab === "detail" ? <div className="service-detail-tab-content">
      <section className="detail-section"><h3>服务内容与参考价格</h3><div className="service-detail-items">{(record.serviceItems || []).map((item) => <article key={item.id}><div><b>{item.name}</b><p>{item.content}</p></div><strong>{item.priceText || "待确认"}</strong></article>)}</div></section>
      <section className="detail-section service-introduction"><h3>注意事项</h3><p>{record.precautions}</p></section>
      <section className="detail-section"><h3>服务信息</h3><div className="info-grid"><div><span>服务商</span><b>{record.provider}</b></div><div><span>营业时间</span><b>{record.businessHours || "—"}</b></div><div><span>服务范围</span><b>{getServiceCoverageLabel(record, projects)}</b></div><div><span>电话</span><b>{record.providerPhone}</b></div></div></section>
      <section className="detail-section service-introduction"><h3>服务详情</h3>{record.detailImages?.map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${record.name}服务详情长图 ${index + 1}`}/>)}</section>
    </div> : <section className="detail-section service-review-section"><div className="service-review-heading"><h3>服务评价</h3>{reviewSummary?.count > 0 && <span><b>★ {reviewSummary.average.toFixed(1)}</b> · {reviewSummary.count} 条评价</span>}</div>{reviewSummary?.count > 0 ? <div className="service-review-list">{reviewSummary.reviews.map((review) => <article key={review.recordId}><header><b>{"★".repeat(review.rating)}（{review.rating} 星）</b><span>{review.reviewerName} · {formatServiceAssistanceTime(review.submittedAt)}</span></header><p>{review.text || "仅评分，未填写评价内容"}</p></article>)}</div> : <div className="service-review-empty">暂无评价</div>}</section>}
  </AdminDrawer>;
}

function ServiceAssistanceRecordDrawer({ record, elderly, onClose }) {
  const elderlyName = elderly?.name || record.elder?.name || "老人档案已移除";
  const assistanceTitle = getServiceAssistanceTitle(record, elderlyName);
  const assistanceStatus = getServiceAssistanceStatus(record);
  const assistanceType = getServiceAssistanceRecordType(record);
  const initiatedAt = getServiceAssistanceTime(record);
  const workflowEvents = [...(record.workflowEvents || [])].sort((first, second) => `${first.createdAt || ""}`.localeCompare(`${second.createdAt || ""}`));
  const handlingCompleted = record.familyHandlingStatus === "completed" && record.handlingCompletedBy && record.handlingCompletedAt;
  return (
    <AdminDrawer title="服务记录详情" ariaLabel="服务记录详情" className="service-booking-drawer" onClose={onClose} footer={<button className="secondary-button" onClick={onClose}>关闭</button>}>
      <div className="service-booking-hero"><span className="service-booking-hero-icon"><ClipboardList size={20}/></span><div><small>{assistanceType} · {getServiceAssistanceSource(record)}</small><h3>{assistanceTitle}</h3><p>发生于 {formatServiceAssistanceTime(initiatedAt)}</p></div><StatusTag>{assistanceStatus}</StatusTag></div>
      <section className="detail-section"><h3>记录概况</h3><div className="info-grid"><div><span>记录编号</span><b>{record.id}</b></div><div><span>记录类型</span><StatusTag>{assistanceType}</StatusTag></div><div><span>老人</span><b>{elderlyName}</b></div><div><span>所属社区</span><b>{record.community?.name || record.projectId || "未归属社区"}</b></div><div><span>服务名称</span><b>{getServiceAssistanceServiceName(record)}</b></div><div><span>服务分类</span><b>{record.service?.categoryName || "—"}</b></div><div><span>服务商</span><b>{record.provider?.name || "—"}</b></div><div><span>服务商电话</span><b>{record.provider?.phone || "—"}</b></div><div><span>发生时间</span><b>{formatServiceAssistanceTime(initiatedAt)}</b></div><div><span>当前状态</span><StatusTag>{assistanceStatus}</StatusTag></div>{isFamilyAssistanceRecord(record) && record.expiredAt && <div><span>48 小时失效时间</span><b>{formatServiceAssistanceTime(record.expiredAt)}</b></div>}</div></section>
      <section className="detail-section"><h3>因果时间线</h3>{workflowEvents.length ? <div className="emergency-timeline">{workflowEvents.map((event) => <div className="emergency-timeline-item" key={event.id || `${event.type}-${event.createdAt}`}><time>{formatServiceAssistanceTime(event.createdAt)}</time><span className="emergency-timeline-axis" aria-hidden="true"><i/></span><div className="emergency-timeline-content"><b>{getServiceAssistanceEventDescription(event)}</b><p>{getServiceAssistanceActor(event)}</p>{event.payload?.appointmentAt && <p>上门时间：{event.payload.appointmentAt}</p>}{event.payload?.feeText && <p>费用：{event.payload.feeText}</p>}{event.payload?.note && <p>备注：{event.payload.note}</p>}</div></div>)}</div> : <div className="service-assistance-timeline-empty">该历史记录没有可追溯的流程事件，后台不补造事件。</div>}</section>
      {isFamilyAssistanceRecord(record) && <section className="detail-section"><h3>处理完成确认</h3><div className="info-grid"><div><span>完成状态</span><b>{handlingCompleted ? "已确认完成" : "尚未确认完成"}</b></div><div><span>确认人</span><b>{handlingCompleted ? record.handlingCompletedBy : "—"}</b></div><div><span>确认时间</span><b>{handlingCompleted ? formatServiceAssistanceTime(record.handlingCompletedAt) : "—"}</b></div></div></section>}
      {record.review && <section className="detail-section"><h3>服务评价</h3><div className="info-grid"><div><span>评分</span><b>{"★".repeat(record.review.rating)}（{record.review.rating} 星）</b></div><div><span>评价时间</span><b>{formatServiceAssistanceTime(record.review.submittedAt)}</b></div><div className="full"><span>评价内容</span><b>{record.review.text || "仅评分，未填写评价内容"}</b></div></div></section>}
    </AdminDrawer>
  );
}

function CommunityActivityPage({ records, registrations, activityCategories, communityName, loadError = "", onRetry, onCreate, onView, onEdit, onUnpublish, onRestore, onViewRegistrations }) {
  const initialFilters = { query: "", activityCategoryId: "全部分类", status: "全部状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [unpublishTarget, setUnpublishTarget] = useState(null);
  const filteredRows = records.filter((record) => {
    const keyword = filters.query.trim().toLowerCase();
    return (!keyword || [record.title, record.description, record.location, record.activityScopeName].some((value) => `${value || ""}`.toLowerCase().includes(keyword)))
      && (filters.activityCategoryId === "全部分类" || record.activityScopeId === filters.activityCategoryId)
      && (filters.status === "全部状态" || record.status === filters.status);
  }).sort((first, second) => `${second.startAt || ""}`.localeCompare(`${first.startAt || ""}`) || `${second.createdAt || second.publishedAt || ""}`.localeCompare(`${first.createdAt || first.publishedAt || ""}`));
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const applyFilters = () => {
    setFilters(draftFilters);
    setPage(1);
  };
  const reset = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
    setPage(1);
  };
  return <>
    <div className="page-heading"><div><h1>社区活动</h1><p>管理{communityName}的活动安排、参加意向及可选直播</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/>新增活动</button></div>
    <section className="panel management-panel community-activity-panel">
      <div className="filters community-activity-filters"><label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => { setDraftFilters((current) => ({ ...current, query: event.target.value })); setPage(1); }} onKeyDown={(event) => { if (event.key === "Enter") applyFilters(); }} placeholder="活动名称、详情、地点或分类"/></div></label><label><span>活动分类</span><select className="select-control filter-select" value={draftFilters.activityCategoryId} onChange={(event) => { setDraftFilters((current) => ({ ...current, activityCategoryId: event.target.value })); setPage(1); }}><option value="全部分类">全部分类</option>{activityCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label><span>活动状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => { setDraftFilters((current) => ({ ...current, status: event.target.value })); setPage(1); }}><option>全部状态</option><option>未开始</option><option>进行中</option><option>已结束</option><option>已下架</option></select></label><div className="filter-actions"><button className="primary-button" onClick={applyFilters}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div></div>
      <div className="table-scroll"><table className="community-activity-table"><thead><tr><th>活动信息</th><th>活动分类</th><th>开始时间 / 地点</th><th>报名阶段</th><th>想参加人数</th><th>直播状态</th><th>活动状态</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {!loadError && rows.map((record) => { const registrationCount = new Set(registrations.filter((item) => item.activityId === record.id && item.status === "想参加").map((item) => item.elderlyId)).size; const live = getActivityLivePresentation(record); return <tr key={record.id}><td><button className="activity-title-cell" onClick={() => onView(record)}><img src={record.cover || getActivityScopeDefaultCover(record)} alt=""/><span><b>{record.title}</b><small>{record.description || "暂无活动说明"}</small></span></button></td><td><StatusTag>{record.activityScopeName}</StatusTag></td><td><div className="stacked-cell"><b>{record.startAt.replace("T", " ")}</b><small>{record.location}</small></div></td><td><div className="stacked-cell"><StatusTag>{record.registrationPhase}</StatusTag><small>截止 {record.registrationEndAt.replace("T", " ")}</small></div></td><td><button className="registration-count-button" onClick={() => onViewRegistrations(record)}>{registrationCount} 人想参加</button></td><td><div className="stacked-cell activity-live-cell"><StatusTag>{live.label}</StatusTag><small>{live.detail}</small></div></td><td><StatusTag>{record.status}</StatusTag></td><td className="sticky-right"><button className="table-action" onClick={() => onEdit(record)}>编辑</button><button className="table-action" onClick={() => onViewRegistrations(record)}>查看参加意向</button>{record.isOffline ? <button className="table-action" onClick={() => onRestore(record.id)}>重新上架</button> : <button className="table-action danger-text" onClick={() => setUnpublishTarget(record)}>下架</button>}</td></tr>; })}
        {loadError && <tr><td colSpan="8"><div className="empty-table-state activity-load-error"><b>活动数据加载失败</b><span>已保留当前搜索、分类和状态筛选条件，请稍后重试。</span><button className="secondary-button" onClick={onRetry}><RefreshCw size={15}/>重新加载</button></div></td></tr>}
        {!loadError && !rows.length && <tr><td colSpan="8"><div className="empty-table-state">{records.length ? "当前分类和筛选条件下暂无活动" : "当前社区暂无活动"}</div></td></tr>}
      </tbody></table></div><div className="pagination"><span>共 {filteredRows.length} 条活动，当前展示 {rows.length} 条</span><div><select className="select-button" aria-label="每页条数" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value="10">10 条/页</option><option value="20">20 条/页</option><option value="50">50 条/页</option></select><button className="page-arrow" aria-label="上一页" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={15}/></button><button className="page-number active">{currentPage}</button><button className="page-arrow" aria-label="下一页" disabled={currentPage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}><ChevronRight size={15}/></button></div></div>
    </section>
    {unpublishTarget && <AdminConfirm title="下架活动" description={`确定下架“${unpublishTarget.title}”吗？`} impacts={["下架后老人端不再展示该活动。", "历史参加意向继续保留。"]} danger confirmLabel="确认下架" cancelLabel="取消" onClose={() => setUnpublishTarget(null)} onConfirm={() => { onUnpublish(unpublishTarget.id); setUnpublishTarget(null); }}/>}
  </>;
}

function compressUploadedImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.onload = () => {
      const image = new window.Image();
      image.onerror = () => reject(new Error("图片格式无法识别"));
      image.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / image.width, maxSide / image.height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve({ id: `IMG-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: file.name, url: canvas.toDataURL("image/jpeg", 0.78) });
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function escapeRichText(value = "") {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function legacyContentToHtml(text = "", images = []) {
  const paragraphs = String(text).split(/\n+/).filter(Boolean).map((paragraph) => `<p>${escapeRichText(paragraph)}</p>`).join("");
  const imageHtml = images.filter((image) => image?.url).map((image) => `<p><img src="${escapeRichText(image.url)}" alt="${escapeRichText(image.name || "正文图片")}" /></p>`).join("");
  return paragraphs || imageHtml ? `${paragraphs}${imageHtml}` : "<p><br></p>";
}

function richTextToPlainText(html = "") {
  const container = document.createElement("div");
  container.innerHTML = html;
  return (container.textContent || "").replace(/\s+/g, " ").trim();
}

function countVisibleCharacters(value = "") {
  return Array.from(String(value)).length;
}

function RichTextEditor({ label, value, readOnly = false, error, onChange }) {
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);
  const [uploadError, setUploadError] = useState("");
  const [fontSize, setFontSize] = useState("3");

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) editorRef.current.innerHTML = value || "<p><br></p>";
  }, [value]);

  const rememberSelection = () => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editorRef.current?.contains(selection.anchorNode)) return;
    savedRangeRef.current = selection.getRangeAt(0).cloneRange();
  };
  const restoreSelection = () => {
    const selection = window.getSelection();
    if (!selection || !savedRangeRef.current) return;
    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
  };
  const emitValue = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };
  const runCommand = (command, commandValue = null) => {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, commandValue);
    emitValue();
    rememberSelection();
  };
  const insertImages = async (fileList) => {
    const currentCount = editorRef.current?.querySelectorAll("img").length || 0;
    const files = Array.from(fileList || []).slice(0, Math.max(0, 6 - currentCount));
    if (!files.length) {
      setUploadError(currentCount >= 6 ? "正文中最多插入 6 张图片" : "");
      return;
    }
    try {
      const images = await Promise.all(files.map(compressUploadedImage));
      editorRef.current?.focus();
      restoreSelection();
      const html = images.map((image) => `<p><img src="${image.url}" alt="${escapeRichText(image.name)}" /></p>`).join("");
      document.execCommand("insertHTML", false, `${html}<p><br></p>`);
      emitValue();
      rememberSelection();
      setUploadError("");
    } catch (imageError) {
      setUploadError(imageError.message || "图片插入失败，请重试");
    }
  };

  if (readOnly) return <div className="rich-text-field rich-text-readonly"><span>{label}</span><div className="rich-text-preview" dangerouslySetInnerHTML={{ __html: value || "<p>未填写内容</p>" }}/></div>;

  return <div className="rich-text-field">
    <span>{label}</span>
    <div className="rich-text-editor-shell">
      <div className="rich-text-toolbar">
        <select aria-label="字体大小" value={fontSize} onMouseDown={rememberSelection} onChange={(event) => { setFontSize(event.target.value); runCommand("fontSize", event.target.value); }}><option value="2">小号</option><option value="3">正文</option><option value="5">大号</option></select>
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("bold")}><b>B</b> 加粗</button>
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("insertUnorderedList")}>项目符号</button>
        <label>插入图片<input type="file" accept="image/*" multiple onClick={rememberSelection} onChange={(event) => { insertImages(event.target.files); event.target.value = ""; }}/></label>
      </div>
      <div ref={editorRef} className="rich-text-editor" contentEditable suppressContentEditableWarning data-placeholder="请输入文字，也可以在光标位置插入图片" onInput={emitValue} onMouseUp={rememberSelection} onKeyUp={rememberSelection} onBlur={rememberSelection} onPaste={(event) => { event.preventDefault(); document.execCommand("insertText", false, event.clipboardData.getData("text/plain")); emitValue(); }} onDrop={(event) => event.preventDefault()}/>
    </div>
    {(error || uploadError) && <small className="field-error">{error || uploadError}</small>}
  </div>;
}

function RecommendationSyncSection({ checked, onChange, startsAt, endsAt, onStartsAtChange, onEndsAtChange, validityError }) {
  return <div className="form-section recommendation-sync-section">
    <h3>推荐同步</h3>
    <label className="recommendation-sync-control">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)}/>
      <span>
        <b>同步到推荐</b>
        <small>启用后，此内容将在设定时间内同步展示到推荐区域。</small>
      </span>
      <StatusTag>{checked ? "已开启" : "未开启"}</StatusTag>
    </label>
    {checked && <div className="recommendation-sync-validity">
      <div className="form-row">
        <label><span>生效时间 *</span><input type="datetime-local" value={startsAt} onChange={(event) => onStartsAtChange(event.target.value)}/></label>
        <label><span>失效时间 *</span><input type="datetime-local" value={endsAt} onChange={(event) => onEndsAtChange(event.target.value)}/></label>
      </div>
      {validityError && <small className="field-error">{validityError}</small>}
    </div>}
  </div>;
}

function CommunityActivityDrawer({ record, mode = "edit", activityCategories, currentProject, onClose, onSave, onAddActivityCategory, onSetLiveMockState }) {
  const readOnly = mode === "view";
  const [form, setForm] = useState(() => {
    if (record) {
      const { contentImages = [], ...rest } = normalizeCommunityActivityScope(record);
      return { ...rest, contentHtml: record.contentHtml || legacyContentToHtml(record.description, contentImages) };
    }
    return { projectId: currentProject?.id, title: "", activityScopeId: "", activityScopeName: "", category: "", description: "", contentHtml: "<p><br></p>", cover: "", startAt: "", endAt: "", location: "", capacity: 30, registrationStartAt: "", registrationEndAt: "", isOffline: false, contact: "", liveEnabled: false, liveStatus: "not_started", scheduledLiveStartAt: "", zoomMeetingId: "", zoomMeetingPassword: "", zoomJoinUrl: "", liveMockState: "normal" };
  });
  const [errors, setErrors] = useState({});
  const [categoryCreatorOpen, setCategoryCreatorOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryCreatorError, setCategoryCreatorError] = useState("");
  const [categoryCreatedNotice, setCategoryCreatedNotice] = useState("");
  useEffect(() => {
    if (!categoryCreatedNotice) return undefined;
    const timer = window.setTimeout(() => setCategoryCreatedNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [categoryCreatedNotice]);
  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };
  const uploadCover = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update("cover", String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const selectActivityCategory = (categoryId) => {
    if (categoryId === "__add_activity_category__") {
      setCategoryCreatorOpen(true);
      setNewCategoryName("");
      setCategoryCreatorError("");
      return;
    }
    const selectedCategory = activityCategories.find((category) => category.id === categoryId);
    setForm((current) => ({ ...current, activityScopeId: selectedCategory?.id || "", activityScopeName: selectedCategory?.name || "", category: selectedCategory?.name || "" }));
    setErrors((current) => { const next = { ...current }; delete next.activityScopeId; return next; });
  };
  const createActivityCategory = () => {
    const name = newCategoryName.trim();
    const length = countVisibleCharacters(name);
    if (length < 2 || length > 20) {
      setCategoryCreatorError("活动分类名称需为 2–20 个字符");
      return;
    }
    if (activityCategories.some((category) => category.name.trim().toLowerCase() === name.toLowerCase())) {
      setCategoryCreatorError("当前社区已存在同名活动分类");
      return;
    }
    const createdCategory = onAddActivityCategory(name);
    setForm((current) => ({ ...current, activityScopeId: createdCategory.id, activityScopeName: createdCategory.name, category: createdCategory.name }));
    setErrors((current) => { const next = { ...current }; delete next.activityScopeId; return next; });
    setCategoryCreatorOpen(false);
    setNewCategoryName("");
    setCategoryCreatorError("");
    setCategoryCreatedNotice(`活动分类“${createdCategory.name}”已新增并自动选中`);
  };
  const save = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "请输入活动名称";
    if (!form.activityScopeId) nextErrors.activityScopeId = "请选择活动分类";
    if (!form.startAt || !form.endAt) nextErrors.time = "请选择活动开始和结束时间";
    if (form.startAt && form.endAt && form.startAt >= form.endAt) nextErrors.time = "结束时间必须晚于开始时间";
    if (!form.registrationStartAt || !form.registrationEndAt) nextErrors.registration = "请选择报名开始和截止时间";
    if (!form.location.trim()) nextErrors.location = "请输入活动地点";
    if (!form.contact.trim()) nextErrors.contact = "请输入联系电话";
    Object.assign(nextErrors, validateActivityLiveConfig(form));
    const plainContent = richTextToPlainText(form.contentHtml);
    if (!plainContent) nextErrors.contentHtml = "请输入活动详情内容";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSave({ ...form, category: form.activityScopeName, isOffline: record ? form.isOffline : false, title: form.title.trim(), location: form.location.trim(), contact: form.contact.trim(), zoomMeetingId: form.zoomMeetingId.trim(), zoomMeetingPassword: form.zoomMeetingPassword.trim(), zoomJoinUrl: form.zoomJoinUrl.trim(), description: plainContent, contentHtml: form.contentHtml });
  };
  const retainedLiveConfig = Boolean(form.scheduledLiveStartAt || form.zoomMeetingId || form.zoomMeetingPassword || form.zoomJoinUrl);
  const livePresentation = getActivityLivePresentation(form);
  const defaultScopeCover = form.activityScopeId ? getActivityScopeDefaultCover(form) : "";
  return <><div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className={`drawer community-activity-drawer ${readOnly ? "drawer-readonly" : ""}`} role="dialog" aria-modal="true" aria-label={readOnly ? "活动详情" : record ? "编辑活动" : "新增活动"}>
    <header><div><h2>{readOnly ? "活动详情" : record ? "编辑活动" : "新增活动"}</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
    <div className="drawer-body"><div className="form-section"><h3>活动内容</h3><div className="activity-cover-field"><span>活动封面</span><div className="activity-cover-upload">{form.cover ? <img src={form.cover} alt="活动封面预览"/> : defaultScopeCover ? <img src={defaultScopeCover} alt={`${form.activityScopeName}默认图标`}/> : <span><CalendarDays size={22}/></span>}<div><b>{form.cover ? "已选择活动封面" : form.activityScopeName ? `使用“${form.activityScopeName}”默认图标` : "上传活动封面"}</b><small>未上传时按活动分类展示默认图标</small></div><label className="secondary-button">{form.cover ? "更换图片" : "选择图片"}<input type="file" accept="image/*" onChange={(event) => uploadCover(event.target.files?.[0])}/></label></div></div><label><span>活动名称 *</span><input value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="请输入活动名称"/>{errors.title && <small className="field-error">{errors.title}</small>}</label><label><span>活动分类 *</span><select className="select-control form-select-native" value={form.activityScopeId} disabled={readOnly} onChange={(event) => selectActivityCategory(event.target.value)}><option value="">请选择活动分类</option>{activityCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}{!readOnly && <option value="__add_activity_category__">＋ 新增活动分类</option>}</select>{errors.activityScopeId && <small className="field-error">{errors.activityScopeId}</small>}</label><RichTextEditor label="活动详情内容 *" value={form.contentHtml} readOnly={readOnly} error={errors.contentHtml} onChange={(html) => update("contentHtml", html)}/></div>
      <div className="form-section community-activity-time-section"><h3>时间、地点与报名</h3><div className="form-row"><label><span>开始时间 *</span><input type="datetime-local" value={form.startAt} onChange={(event) => update("startAt", event.target.value)}/></label><label><span>结束时间 *</span><input type="datetime-local" value={form.endAt} onChange={(event) => update("endAt", event.target.value)}/></label></div>{errors.time && <small className="field-error">{errors.time}</small>}<label><span>活动地点 *</span><input value={form.location} onChange={(event) => update("location", event.target.value)} placeholder="请输入活动地点"/>{errors.location && <small className="field-error">{errors.location}</small>}</label><div className="form-row"><label><span>报名开始 *</span><input type="datetime-local" value={form.registrationStartAt} onChange={(event) => update("registrationStartAt", event.target.value)}/></label><label><span>报名截止 *</span><input type="datetime-local" value={form.registrationEndAt} onChange={(event) => update("registrationEndAt", event.target.value)}/></label></div>{errors.registration && <small className="field-error">{errors.registration}</small>}<label><span>名额</span><input type="number" min="1" value={form.capacity} onChange={(event) => update("capacity", Number(event.target.value))}/></label><label><span>联系电话 *</span><input type="tel" value={form.contact} onChange={(event) => update("contact", event.target.value)} placeholder="例如：+65 6273 2288"/>{errors.contact && <small className="field-error">{errors.contact}</small>}</label><small className="field-help">活动状态由报名时间和活动时间自动计算，无需手动选择。</small></div>
      <div className="form-section community-activity-live-section"><div className="form-section-heading"><div><h3>Zoom 直播</h3><p>仅维护活动的 Zoom 会议信息，不在后台控制开始或结束</p></div>{!readOnly && <label className="activity-live-toggle"><input type="checkbox" checked={form.liveEnabled} onChange={(event) => update("liveEnabled", event.target.checked)}/><span>{form.liveEnabled ? "提供直播" : "不提供"}</span></label>}</div>
        {readOnly && <div className="activity-live-summary"><div><span>Zoom 直播状态</span><StatusTag>{livePresentation.label}</StatusTag></div><small>{livePresentation.detail}；状态由 Zoom 同步，社区后台不控制开始或结束。</small></div>}
        {(form.liveEnabled || (readOnly && retainedLiveConfig)) && <div className="activity-live-fields"><label><span>预计开播时间 *</span><input type="datetime-local" value={form.scheduledLiveStartAt} disabled={readOnly || !form.liveEnabled} onChange={(event) => update("scheduledLiveStartAt", event.target.value)}/>{errors.scheduledLiveStartAt && <small className="field-error">{errors.scheduledLiveStartAt}</small>}</label><div className="form-row"><label><span>Zoom 会议 ID *</span><input inputMode="numeric" value={form.zoomMeetingId} disabled={readOnly || !form.liveEnabled} onChange={(event) => update("zoomMeetingId", event.target.value)} placeholder="例如：856 2011 4028"/>{errors.zoomMeetingId && <small className="field-error">{errors.zoomMeetingId}</small>}</label><label><span>Zoom 会议密码</span><input value={form.zoomMeetingPassword} disabled={readOnly || !form.liveEnabled} onChange={(event) => update("zoomMeetingPassword", event.target.value)} placeholder="如会议设置密码则填写"/></label></div><label><span>Zoom 加入链接</span><input value={form.zoomJoinUrl} disabled={readOnly || !form.liveEnabled} onChange={(event) => update("zoomJoinUrl", event.target.value)} placeholder="可选，例如：https://zoom.us/j/85620114028"/><small className="field-help">老人端优先拉起 Zoom App；拉起失败时使用该链接进入 Zoom H5。</small>{errors.zoomJoinUrl && <small className="field-error">{errors.zoomJoinUrl}</small>}</label></div>}
        {!form.liveEnabled && !retainedLiveConfig && <div className="activity-live-empty">当前活动不提供直播，老人端仅展示线下活动信息。</div>}
      </div>
    </div><footer><button className="secondary-button" onClick={onClose}>{readOnly ? "关闭" : "取消"}</button>{!readOnly && <button className="primary-button" onClick={save}>{record ? "保存修改" : "发布活动"}</button>}</footer>
  </aside></div>{categoryCreatorOpen && <AdminModal title="新增活动分类" ariaLabel="新增活动分类" className="activity-category-modal-layer" onClose={() => setCategoryCreatorOpen(false)} footer={<><button className="secondary-button" onClick={() => setCategoryCreatorOpen(false)}>取消</button><button className="primary-button" onClick={createActivityCategory}>确认新增分类</button></>}><div className="activity-category-modal-body"><p>新增后仅保存到当前社区，并立即用于本次活动。</p><label><span>分类名称 *</span><input maxLength="20" value={newCategoryName} onChange={(event) => { setNewCategoryName(event.target.value); setCategoryCreatorError(""); }} onKeyDown={(event) => { if (event.key === "Enter") createActivityCategory(); }} placeholder="请输入 2–20 个字符"/>{categoryCreatorError && <small className="field-error">{categoryCreatorError}</small>}</label></div></AdminModal>}{categoryCreatedNotice && <AdminToast message={categoryCreatedNotice} onClose={() => setCategoryCreatedNotice("")}/>}</>;
}

function ActivityRegistrationsDrawer({ activity, registrations, elderlyRecords, onClose }) {
  const [query, setQuery] = useState("");
  const interestedRegistrations = Array.from(new Map(registrations.filter((registration) => registration.activityId === activity.id && registration.status === "想参加").map((registration) => [registration.elderlyId, registration])).values());
  const rows = interestedRegistrations.map((registration) => ({ ...registration, elderly: elderlyRecords.find((record) => record.id === registration.elderlyId) })).filter((registration) => {
    const keyword = query.trim().toLowerCase();
    return !keyword || [registration.elderly?.name, registration.elderly?.phone, registration.elderly?.project, registration.elderly?.community].some((value) => `${value || ""}`.toLowerCase().includes(keyword));
  });
  const activeCount = interestedRegistrations.length;
  const reset = () => {
    setQuery("");
  };
  return <AdminDrawer title="老人参加意向" ariaLabel={`${activity.title}参加意向`} className="activity-registration-drawer" onClose={onClose} footer={<><span>当前展示 {rows.length} 条意向记录</span><button className="secondary-button" onClick={onClose}>关闭</button></>}>
    <div className="activity-registration-summary"><div className="activity-registration-summary-main"><span>活动</span><b>{activity.title}</b><small>{activity.activityScopeName} · {activity.startAt.replace("T", " ")}</small></div><div className="activity-registration-summary-count"><span>有参加意向</span><b>{activeCount}</b></div><p>这里只记录老人端反馈结果，不代表社区已经确认报名名额。</p></div>
    <div className="activity-registration-filters"><label><span>搜索老人</span><div className="input-wrap"><Search size={16}/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="姓名或手机号"/></div></label><div><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div></div>
    <div className="activity-registration-table-wrap"><table className="activity-registration-table"><thead><tr><th>老人信息</th><th>联系电话</th><th>提交时间</th></tr></thead><tbody>{rows.map((registration) => <tr key={registration.elderlyId}><td>{registration.elderly ? <div className="elderly-name-cell"><span className="person-avatar">{registration.elderly.name.slice(-1)}</span><span><b>{registration.elderly.name}</b><small>{registration.elderly.gender} · {registration.elderly.age} 岁</small></span></div> : "老人档案已移除"}</td><td>{registration.elderly?.phone || "电话待补充"}</td><td>{registration.registeredAt}</td></tr>)}{!rows.length && <tr><td colSpan="3"><div className="empty-table-state">{interestedRegistrations.length ? "暂无符合搜索条件的老人" : "暂无老人提交我想参加"}</div></td></tr>}</tbody></table></div>
  </AdminDrawer>;
}

function CommunityTopicPanel({ records, contentRecords, scenario = "normal", onRetry, onCreate, onView, onCloseTopic }) {
  const initialFilters = { query: "", initiator: "全部来源", referenced: "全部", status: "全部状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [closeTarget, setCloseTarget] = useState(null);
  const [toast, setToast] = useState("");
  const visibleRecords = scenario === "empty" ? [] : records;
  const rows = visibleRecords.filter((record) => {
    const keyword = filters.query.trim().toLowerCase();
    const matchesKeyword = !keyword || [record.title, record.body, record.initiatorName, record.referenceSnapshot?.title].some((value) => `${value || ""}`.toLowerCase().includes(keyword));
    return matchesKeyword
      && (filters.initiator === "全部来源" || (filters.initiator === "老人发起" ? record.initiatorType === "elderly" : record.initiatorType === "admin"))
      && (filters.referenced === "全部" || (filters.referenced === "已引用" ? Boolean(record.referenceContentId) : !record.referenceContentId))
      && (filters.status === "全部状态" || (filters.status === "进行中" ? record.status === "open" : record.status === "closed"));
  }).sort((a, b) => {
    const timeDifference = `${b.publishedAt || b.createdAt || ""}`.localeCompare(`${a.publishedAt || a.createdAt || ""}`);
    if (timeDifference) return timeDifference;
    const firstOrder = Number(a.creationOrder) || Number(`${a.id || ""}`.match(/(\d+)$/)?.[1]) || 0;
    const secondOrder = Number(b.creationOrder) || Number(`${b.id || ""}`.match(/(\d+)$/)?.[1]) || 0;
    return secondOrder - firstOrder;
  });
  const referenceStatus = (record) => {
    if (!record.referenceContentId) return "";
    const source = contentRecords.find((item) => item.id === record.referenceContentId);
    return source && getCommunityContentStatus(source) === "已发布" && source.type === "生活资讯" ? "有效" : "已失效";
  };
  const reset = () => { setDraftFilters(initialFilters); setFilters(initialFilters); };
  return <><div className="page-heading"><div><h1>社区话题运营</h1><p>查看{records[0]?.communityName || "当前社区"}全部话题、一级评论及关闭状态</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/>创建话题</button></div><section className="panel management-panel community-topic-panel">
    <div className="filters community-topic-filters">
      <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="话题标题、发起人或引用资讯"/></div></label>
      <label><span>发起来源</span><select className="select-control filter-select" value={draftFilters.initiator} onChange={(event) => setDraftFilters((current) => ({ ...current, initiator: event.target.value }))}><option>全部来源</option><option>后台发起</option><option>老人发起</option></select></label>
      <label><span>引用资讯</span><select className="select-control filter-select" value={draftFilters.referenced} onChange={(event) => setDraftFilters((current) => ({ ...current, referenced: event.target.value }))}><option>全部</option><option>已引用</option><option>未引用</option></select></label>
      <label><span>话题状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}><option>全部状态</option><option>进行中</option><option>已关闭</option></select></label>
      <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div>
    </div>
    {scenario === "loadError" ? <div className="topic-load-error"><AlertTriangle size={28}/><b>社区话题加载失败</b><span>搜索和筛选条件已保留，请重新加载。</span><button className="secondary-button" onClick={onRetry}><RefreshCw size={15}/>重新加载</button></div> : <><div className="table-toolbar"><div><span className="result-count">共 {rows.length} 个话题</span><span className="toolbar-note">按发布时间倒序，仅展示当前社区数据</span></div></div>
      <div className="table-scroll"><table className="community-topic-table"><thead><tr><th>话题标题</th><th>发起人</th><th>引用生活资讯</th><th>评论数</th><th>发布时间</th><th>状态</th><th className="sticky-right">操作</th></tr></thead><tbody>
          {rows.map((record) => <tr key={record.id}><td><button className="topic-title-cell" onClick={() => onView(record)}><b>{record.title}</b><small>{record.body}</small></button></td><td><b>{record.initiatorName}</b></td><td>{record.referenceSnapshot ? <div className="stacked-cell"><b>{record.referenceSnapshot.title}</b><small className={referenceStatus(record) === "已失效" ? "danger-text" : ""}>{referenceStatus(record) === "已失效" ? "原文暂不可用" : "可查看原文"}</small></div> : <span className="muted-text">未引用</span>}</td><td>{record.commentCount} 条</td><td>{record.publishedAt || record.createdAt}</td><td><StatusTag>{record.status === "open" ? "进行中" : "已关闭"}</StatusTag></td><td className="sticky-right community-topic-actions"><button className="table-action" onClick={() => onView(record)}>详情</button>{record.status === "open" && <button className="table-action danger-text" onClick={() => setCloseTarget(record)}>关闭话题</button>}</td></tr>)}
          {!rows.length && <tr><td colSpan="7"><div className="empty-table-state">{visibleRecords.length ? "暂无符合筛选条件的社区话题" : "当前社区暂无话题"}</div></td></tr>}
      </tbody></table></div><div className="pagination"><span>当前展示 {rows.length} 条数据</span></div></>}
  </section>{closeTarget && <CommunityTopicCloseModal topic={closeTarget} onClose={() => setCloseTarget(null)} onConfirm={onCloseTopic} onSuccess={() => setToast("话题已关闭")}/>} {toast && <AdminToast message={toast} onClose={() => setToast("")}/>}</>;
}

function CommunityTopicCreateDrawer({ currentProject, contentRecords, onClose, onSave }) {
  const [form, setForm] = useState({ title: "", body: "", referenceContentId: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const availableReferences = contentRecords.filter((record) => record.type === "生活资讯" && isCommunityContentAvailable(record));
  const selectedReference = availableReferences.find((record) => record.id === form.referenceContentId);
  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "", submit: "" }));
  };
  const submit = async () => {
    if (savingRef.current) return;
    const title = form.title.trim();
    const body = form.body.trim();
    const nextErrors = {};
    if (!title) nextErrors.title = "请输入话题标题";
    else if (countVisibleCharacters(title) > 50) nextErrors.title = "话题标题不能超过 50 个字符";
    if (!body) nextErrors.body = "请输入话题正文";
    else if (countVisibleCharacters(body) > 300) nextErrors.body = "话题正文不能超过 300 个字符";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave({
        title,
        body,
        bodyHtml: legacyContentToHtml(body),
        projectId: currentProject.id,
        communityId: communityLifeMock.communities.find((item) => item.projectId === currentProject.id)?.communityId || currentProject.id,
        referenceContentId: selectedReference?.id || null,
        referenceSnapshot: selectedReference ? { title: selectedReference.title, summary: selectedReference.description || "", coverUrl: selectedReference.cover || selectedReference.coverUrl || "" } : null,
      });
    } catch (error) {
      setErrors((current) => ({ ...current, submit: error.message || "发布失败，已保留填写内容，请重试" }));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return <AdminDrawer title="创建话题" ariaLabel="创建社区话题" className="community-topic-drawer topic-create-drawer" onClose={onClose} footer={<><button className="secondary-button" disabled={saving} onClick={onClose}>取消</button><button className="primary-button" disabled={saving} onClick={submit}>{saving ? "发布中..." : "发布话题"}</button></>}>
    <div className="form-section topic-create-section"><h3>话题内容</h3><label><span>话题标题 *</span><input autoFocus maxLength="50" value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="请输入话题标题"/>{errors.title && <small className="field-error">{errors.title}</small>}<small className="field-counter">{countVisibleCharacters(form.title)} / 50</small></label><label><span>话题正文 *</span><textarea maxLength="300" rows="6" value={form.body} onChange={(event) => update("body", event.target.value)} placeholder="请输入话题正文"/>{errors.body && <small className="field-error">{errors.body}</small>}<small className="field-counter">{countVisibleCharacters(form.body)} / 300</small></label></div>
    <div className="form-section topic-create-section"><h3>引用生活资讯（选填）</h3><p className="section-helper">仅可引用当前社区已发布且当前有效的生活资讯。</p><label><span>生活资讯</span><select className="form-select-native" value={form.referenceContentId} onChange={(event) => update("referenceContentId", event.target.value)}><option value="">不引用生活资讯</option>{availableReferences.map((record) => <option key={record.id} value={record.id}>{record.title}</option>)}</select></label>{selectedReference && <div className="topic-create-reference"><b>{selectedReference.title}</b><p>{selectedReference.description || "暂无内容摘要"}</p></div>}</div>
    {errors.submit && <div className="form-error-banner" role="alert">{errors.submit}</div>}
  </AdminDrawer>;
}

function SafetyNewsPage({ records, contentType, communityName, onCreate, onView, onEdit, onStatusChange }) {
  const initialFilters = { query: "", status: "全部状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const showAudience = contentType !== "警惕事项";
  const columnCount = 4 + Number(showAudience);
  const rows = records.filter((record) => {
    const keyword = filters.query.trim().toLowerCase();
    const matchesKeyword = !keyword || [record.title, record.description, record.content].some((value) => `${value || ""}`.toLowerCase().includes(keyword));
    const derivedStatus = getCommunityContentStatus(record);
    return record.type === contentType
      && matchesKeyword
      && (filters.status === "全部状态" || derivedStatus === filters.status);
  }).sort((first, second) => `${second.publishAt || ""}`.localeCompare(`${first.publishAt || ""}`) || first.id.localeCompare(second.id));
  const reset = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
  };

  return (
    <>
      <div className="page-heading"><div><h1>{contentType}</h1><p>管理{communityName}的{contentType}，内容仅在当前社区内维护</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/>新增{contentType === "生活资讯" ? "资讯" : contentType === "社区公告" ? "公告" : "事项"}</button></div>
      <section className="panel management-panel safety-news-panel">
        <div className="filters safety-news-filters">
          <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters(draftFilters); }} placeholder="内容标题、摘要或正文"/></div></label>
          <label><span>发布状态</span><select className="select-control filter-select" value={draftFilters.status} onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}><option>全部状态</option><option>已发布</option><option>已停用</option></select></label>
          <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div>
        </div>
        <div className="table-scroll">
          <table className={`safety-news-table ${showAudience ? "" : "without-audience"}`}>
            <thead><tr><th>内容标题</th>{showAudience && <th>适用对象</th>}<th>发布时间</th><th>状态</th><th className="sticky-right">操作</th></tr></thead>
            <tbody>
              {rows.map((record) => { const status = getCommunityContentStatus(record); return <tr key={record.id}><td><button className="safety-title-cell" onClick={() => onView(record)}><b>{record.title}</b><small>{record.description || "未填写摘要"}</small></button></td>{showAudience && <td>{record.audience}</td>}<td>{record.publishAt || <span className="muted-text">—</span>}</td><td><StatusTag>{status}</StatusTag></td><td className="sticky-right"><button className="table-action" onClick={() => onView(record)}>详情</button><button className="table-action" onClick={() => onEdit(record)}>编辑</button><button className={`table-action ${status === "已发布" ? "danger-text" : ""}`} onClick={() => status === "已发布" ? setConfirmTarget(record) : onStatusChange(record.id, "已发布")}>{status === "已发布" ? "停用" : "重新发布"}</button></td></tr>; })}
              {!rows.length && <tr><td colSpan={columnCount}><div className="empty-table-state">当前社区暂无符合条件的内容</div></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pagination"><span>当前展示 {rows.length} 条数据</span></div>
      </section>
      {confirmTarget && <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭停用确认" onClick={() => setConfirmTarget(null)}/><section className="confirm-dialog" role="dialog" aria-modal="true" aria-label="停用社区内容"><span className="confirm-icon warning"><AlertTriangle size={20}/></span><h3>停用“{confirmTarget.title}”？</h3><p>停用后内容不再进入老人端展示，也不会再出现在推荐策略的可选来源中。</p><div><button className="secondary-button" onClick={() => setConfirmTarget(null)}>取消</button><button className="danger-button" onClick={() => { onStatusChange(confirmTarget.id, "已停用"); setConfirmTarget(null); }}>确认停用</button></div></section></div>}
    </>
  );
}

function SafetyNewsDrawer({ record, mode = "edit", contentType = "社区公告", currentProject, onClose, onSave }) {
  const readOnly = mode === "view";
  const isCreate = !record;
  const coverRequired = (record?.type || contentType) === "社区公告";
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => {
    if (record) {
      const { contentImages = [], ...rest } = record;
      return {
        ...rest,
        source: record.source || currentProject?.name || "",
        audience: record.audience || "当前社区全部老人",
        displayOrder: Number.isInteger(Number(record.displayOrder)) && Number(record.displayOrder) >= 1 ? Number(record.displayOrder) : 1,
        syncToRecommendation: record.syncToRecommendation ?? true,
        contentHtml: record.contentHtml || legacyContentToHtml(record.content, contentImages),
      };
    }
    return {
      projectId: currentProject?.id,
      title: "",
      type: contentType,
      content: "",
      contentHtml: "<p><br></p>",
      description: "",
      cover: "",
      source: currentProject?.name || "",
      audience: "当前社区全部老人",
      publishAt: "2026-08-24 10:00",
      validUntil: "2026-09-24 23:59",
      displayOrder: 1,
      status: "已发布",
      syncToRecommendation: false,
      recommendationStartsAt: "",
      recommendationEndsAt: "",
      recommendationEndAuto: true,
    };
  });
  const [errors, setErrors] = useState({});
  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      if (field === "title" && countVisibleCharacters(String(value).trim()) > 50) next.title = "内容标题最多 50 个字符";
      if (field === "description" && countVisibleCharacters(value) > 200) next.description = "内容摘要最多 200 个字符";
      if (field === "contentHtml" && countVisibleCharacters(richTextToPlainText(value)) > 10000) next.contentHtml = "正文内容最多 10000 个字符";
      return next;
    });
  };
  const selectCover = (file, input) => {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    const supportedType = ["image/jpeg", "image/png", "image/webp"].includes(file.type) || (!file.type && ["jpg", "jpeg", "png", "webp"].includes(extension));
    if (!supportedType) {
      setErrors((current) => ({ ...current, cover: "封面图片仅支持 JPG、PNG 或 WebP 格式" }));
      if (input) input.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, cover: "封面图片不能超过 5MB" }));
      if (input) input.value = "";
      return;
    }
    update("cover", file.name);
    if (input) input.value = "";
  };
  const updateRecommendationStartsAt = (value) => {
    setForm((current) => ({
      ...current,
      recommendationStartsAt: value,
      recommendationEndsAt: current.recommendationEndAuto ? (value ? createAutomaticRecommendationValidity(value).recommendationEndsAt : "") : current.recommendationEndsAt,
    }));
    setErrors((current) => { const next = { ...current }; delete next.recommendationValidity; return next; });
  };
  const updateRecommendationEndsAt = (value) => {
    setForm((current) => ({ ...current, recommendationEndsAt: value, recommendationEndAuto: false }));
    setErrors((current) => { const next = { ...current }; delete next.recommendationValidity; return next; });
  };
  const toggleRecommendationSync = (checked) => {
    setForm((current) => {
      if (!checked) return { ...current, syncToRecommendation: false };
      if (current.recommendationStartsAt && current.recommendationEndsAt) return { ...current, syncToRecommendation: true };
      const validity = createAutomaticRecommendationValidity(current.recommendationStartsAt || communityContentMockNow);
      return { ...current, syncToRecommendation: true, recommendationStartsAt: current.recommendationStartsAt || validity.recommendationStartsAt, recommendationEndsAt: validity.recommendationEndsAt, recommendationEndAuto: true };
    });
    setErrors((current) => { const next = { ...current }; delete next.recommendationValidity; return next; });
  };
  const submit = () => {
    const nextErrors = {};
    const plainContent = richTextToPlainText(form.contentHtml);
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) nextErrors.title = "请输入内容标题";
    else if (countVisibleCharacters(trimmedTitle) > 50) nextErrors.title = "内容标题最多 50 个字符";
    if (countVisibleCharacters(form.description) > 200) nextErrors.description = "内容摘要最多 200 个字符";
    if (coverRequired && !form.cover) nextErrors.cover = "请上传封面图片";
    if (!plainContent) nextErrors.contentHtml = "请输入正文内容";
    else if (countVisibleCharacters(plainContent) > 10000) nextErrors.contentHtml = "正文内容最多 10000 个字符";
    if (isCreate && form.syncToRecommendation && (!form.recommendationStartsAt || !form.recommendationEndsAt)) nextErrors.recommendationValidity = "请选择推荐生效时间和失效时间";
    else if (isCreate && form.syncToRecommendation && form.recommendationEndsAt <= form.recommendationStartsAt) nextErrors.recommendationValidity = "失效时间必须晚于生效时间";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        content: plainContent,
        contentHtml: form.contentHtml,
        audience: "当前社区全部老人",
        source: `${form.source || ""}`.trim() || currentProject?.name || "",
        status: record ? form.status : "已发布",
        publishAt: record ? form.publishAt || communityContentMockNow : communityContentMockNow,
      };
      if (!isCreate) {
        delete payload.syncToRecommendation;
        delete payload.recommendationStartsAt;
        delete payload.recommendationEndsAt;
        delete payload.recommendationEndAuto;
      }
      onSave(payload);
    } catch (error) {
      setErrors((current) => ({ ...current, submit: error.message || "发布失败，请重试" }));
      setSaving(false);
    }
  };

  return (
    <div className="drawer-layer" role="presentation">
      <button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/>
      <aside className={`drawer safety-news-drawer ${readOnly ? "drawer-readonly" : ""}`} role="dialog" aria-modal="true" aria-label={readOnly ? `${form.type}详情` : record ? `编辑${form.type}` : `新增${form.type}`}>
        <header><div><h2>{readOnly ? `${form.type}详情` : record ? `编辑${form.type}` : `新增${form.type}`}</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header>
        <div className="drawer-body" inert={readOnly ? true : undefined}>
          <div className="form-section safety-content-section">
            <h3>内容信息</h3>
            <div className="cover-field"><span>封面图片{coverRequired ? " *" : ""}</span>{readOnly ? <div className="cover-upload-control cover-readonly"><div className="cover-upload-copy"><span><Upload size={17}/></span><div><b>{form.cover ? "已配置封面" : "默认内容图标"}</b><small>{form.cover ? "封面仅用于列表入口" : "未上传封面时由老人端展示默认图标"}</small></div></div></div> : <div className="cover-upload-control"><div className="cover-upload-copy"><span><Upload size={17}/></span><div><b>{form.cover || "上传封面图片"}</b><small>单张 JPG、PNG 或 WebP，大小不超过 5MB</small></div></div><label className="secondary-button">{form.cover ? "更换图片" : "选择图片"}<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => selectCover(event.target.files?.[0], event.target)}/></label></div>}{errors.cover && <small className="field-error">{errors.cover}</small>}</div>
            <label><span>内容标题 *</span><input value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="请输入内容标题"/>{errors.title && <small className="field-error">{errors.title}</small>}</label>
            <label className="safety-description-field"><span>内容摘要</span><textarea value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="用于列表和推荐资源选择时快速辨别" rows="3"/>{errors.description && <small className="field-error">{errors.description}</small>}</label>
            <RichTextEditor label="正文内容 *" value={form.contentHtml} readOnly={readOnly} error={errors.contentHtml} onChange={(html) => update("contentHtml", html)}/>
          </div>
          {isCreate && !readOnly && <RecommendationSyncSection checked={form.syncToRecommendation} onChange={toggleRecommendationSync} startsAt={form.recommendationStartsAt} endsAt={form.recommendationEndsAt} onStartsAtChange={updateRecommendationStartsAt} onEndsAtChange={updateRecommendationEndsAt} validityError={errors.recommendationValidity}/>}
          {errors.submit && <div className="form-error-banner">{errors.submit}</div>}
        </div>
        <footer><button className="secondary-button" onClick={onClose}>{readOnly ? "关闭" : "取消"}</button>{!readOnly && <button className="primary-button" disabled={saving} onClick={submit}>{saving ? "处理中..." : record ? "保存修改" : "发布"}</button>}</footer>
      </aside>
    </div>
  );
}

function CommunityTopicCloseModal({ topic, onClose, onConfirm, onSuccess }) {
  const [closeReason, setCloseReason] = useState("");
  const [closeError, setCloseError] = useState("");
  const [closing, setClosing] = useState(false);
  const confirmClose = async () => {
    const reason = closeReason.trim();
    if (!reason) { setCloseError("请输入关闭原因"); return; }
    if (countVisibleCharacters(reason) > 100) { setCloseError("关闭原因不能超过 100 个字符"); return; }
    setClosing(true);
    setCloseError("");
    try {
      await onConfirm(topic.id, reason);
      onClose();
      onSuccess?.();
    } catch (error) {
      setCloseError(error.message || "关闭失败，请重试");
    } finally { setClosing(false); }
  };
  return <AdminModal title="关闭话题" ariaLabel="关闭社区话题" className="community-topic-close-modal" onClose={() => !closing && onClose()} footer={<><button className="secondary-button" disabled={closing} onClick={onClose}>取消</button><button className="danger-button" disabled={closing} onClick={confirmClose}>{closing ? "关闭中..." : "确认关闭"}</button></>}><div className="community-topic-close-body"><p>关闭后保留话题正文和历史评论，但所有用户均不能再提交新评论。此操作不会删除话题。</p><label><span>关闭原因 *</span><textarea autoFocus maxLength="100" rows="4" value={closeReason} onChange={(event) => { setCloseReason(event.target.value); setCloseError(""); }} placeholder="请输入关闭原因"/>{closeError && <small className="field-error">{closeError}</small>}<small>{countVisibleCharacters(closeReason)} / 100</small></label></div></AdminModal>;
}

function CommunityTopicDetailDrawer({ topic, comments, contentRecords, currentUser, onClose, onAddComment, onCloseTopic, onViewReference }) {
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [toast, setToast] = useState("");
  const referenceSource = contentRecords.find((record) => record.id === topic.referenceContentId);
  const referenceExpired = topic.referenceContentId && (!referenceSource || referenceSource.type !== "生活资讯" || getCommunityContentStatus(referenceSource) !== "已发布");
  const sortedComments = [...comments].sort((a, b) => `${a.createdAt}`.localeCompare(`${b.createdAt}`));
  const submitComment = async () => {
    const value = commentText.trim();
    if (!value) { setCommentError("请输入评论内容"); return; }
    if (value.length > 500) { setCommentError("评论内容不能超过 500 个字符"); return; }
    setSubmitting(true);
    try {
      await onAddComment(topic.id, value);
      setCommentText("");
      setCommentError("");
      setToast("评论已发布");
    } catch (error) {
      setCommentError(error.message || "评论发布失败，请重试");
    } finally { setSubmitting(false); }
  };
  return <><AdminDrawer title="话题详情" ariaLabel="社区话题详情" className="community-topic-drawer topic-detail-drawer" onClose={onClose} footer={<><button className="secondary-button" onClick={onClose}>关闭</button>{topic.status === "open" && <button className="danger-button" onClick={() => setCloseModalOpen(true)}>关闭话题</button>}</>}>
    <div className="topic-detail-heading"><div className="topic-detail-title-row"><h3>{topic.title}</h3><StatusTag>{topic.status === "open" ? "进行中" : "已关闭"}</StatusTag></div><div className="topic-detail-meta"><span>发起人：<b>{topic.initiatorName}</b></span><span>发布时间：<time>{topic.publishedAt || topic.createdAt}</time></span></div></div>
      <section className="topic-detail-section topic-body-section"><h3>话题正文</h3><div className="rich-text-preview" dangerouslySetInnerHTML={{ __html: topic.bodyHtml }}/></section>
      {topic.referenceSnapshot && <section className="topic-detail-section"><div className="topic-section-heading"><h3>引用生活资讯</h3>{referenceExpired && <StatusTag>原文暂不可用</StatusTag>}</div><div className={`topic-reference-card ${referenceExpired ? "is-expired" : ""}`}><span className="topic-reference-cover"><BookOpen size={20}/></span><div><b>{topic.referenceSnapshot.title}</b><p>{topic.referenceSnapshot.summary}</p><span>{referenceExpired ? "保留话题发布时的内容快照" : "原资讯当前可查看"}</span>{!referenceExpired && <button className="table-action topic-reference-action" onClick={() => onViewReference(referenceSource)}>查看原资讯</button>}</div></div></section>}
      {topic.status === "closed" && <section className="topic-detail-section topic-closed-meta"><h3>关闭信息</h3><div><span>关闭原因</span><b>{topic.closedReason || "未记录"}</b></div><div><span>操作人</span><b>{topic.closedBy || "未记录"}</b></div><div><span>关闭时间</span><b>{topic.closedAt || "未记录"}</b></div></section>}
      <section className="topic-detail-section topic-comment-section"><div className="topic-section-heading topic-comment-heading"><div><h3>一级评论</h3><p>仅支持一级评论，不提供回复或多级评论</p></div><span>{sortedComments.length} 条</span></div><div className="topic-comment-list">{sortedComments.map((comment) => <article key={comment.id}><span className="person-avatar">{comment.authorName.slice(0, 1)}</span><div><header><b>{comment.authorName}</b><time>{comment.createdAt}</time></header><p>{comment.content}</p></div></article>)}{!sortedComments.length && <div className="topic-empty-comments"><MessageSquareText size={26}/><b>暂无评论</b><span>话题已发布，尚未收到留言。</span></div>}</div>
        {topic.status === "open" ? <div className="topic-comment-composer"><div className="topic-current-user"><span className="person-avatar">{currentUser?.name?.slice(0, 1) || "运"}</span><span><b>{currentUser?.name || "当前运营人员"}</b><small>以当前账号发布评论</small></span></div><textarea maxLength="500" rows="4" value={commentText} onChange={(event) => { setCommentText(event.target.value); setCommentError(""); }} placeholder="请输入评论内容"/>{commentError && <small className="field-error">{commentError}</small>}<div><span>{commentText.length} / 500</span><button className="primary-button" disabled={submitting} onClick={submitComment}>{submitting ? "发布中..." : "发布评论"}</button></div></div> : <div className="topic-comment-closed-notice"><AlertTriangle size={18}/><span><b>话题已关闭，不能继续评论</b><small>历史评论继续保留。</small></span></div>}
      </section>
  </AdminDrawer>{closeModalOpen && <CommunityTopicCloseModal topic={topic} onClose={() => setCloseModalOpen(false)} onConfirm={onCloseTopic} onSuccess={() => setToast("话题已关闭")}/>} {toast && <AdminToast message={toast} onClose={() => setToast("")}/>}</>;
}

function AuditLogDetailDrawer({ record, onClose }) {
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭日志详情" onClick={onClose}/><aside className="drawer audit-log-drawer" role="dialog" aria-modal="true" aria-label="操作日志详情"><header><div><h2>日志详情</h2></div><button className="icon-button" aria-label="关闭" onClick={onClose}><X size={19}/></button></header><div className="drawer-body"><section className="detail-section"><h3>操作信息</h3><div className="info-grid"><div><span>操作时间</span><b>{record.time}</b></div><div><span>操作结果</span><b className={`audit-result ${record.result === "成功" ? "success" : "failed"}`}>{record.result}</b></div><div><span>操作人</span><b>{record.operator}</b></div><div><span>所属账号 / 角色</span><b>{record.accountRole}</b></div><div><span>功能模块</span><b>{record.module}</b></div><div><span>操作类型</span><b>{record.action}</b></div><div className="full"><span>操作对象</span><b>{record.target}</b></div><div className="full"><span>IP / 终端</span><b>{record.client}</b></div></div></section><section className="detail-section"><h3>变更摘要</h3><div className="audit-change-grid"><div><span>变更前</span><p>{record.before}</p></div><div><span>变更后</span><p>{record.after}</p></div></div></section><section className="detail-section"><h3>操作摘要</h3><p className="audit-summary-detail">{record.summary}</p>{record.failureReason && <div className="audit-failure-note"><b>失败原因</b><p>{record.failureReason}</p></div>}</section></div><footer><button className="secondary-button" onClick={onClose}>关闭</button></footer></aside></div>;
}

function OperationLogPage({ records = initialPlatformAuditLogs }) {
  const [query, setQuery] = useState("");
  const [operator, setOperator] = useState("");
  const [module, setModule] = useState("全部模块");
  const [action, setAction] = useState("全部类型");
  const [result, setResult] = useState("全部结果");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selected, setSelected] = useState(null);
  const modules = [...new Set(records.map((record) => record.module))];
  const actions = [...new Set(records.map((record) => record.action))];
  const filtered = records.filter((record) => {
    const keyword = query.trim().toLowerCase();
    const keywordMatched = !keyword || `${record.operator}${record.target}`.toLowerCase().includes(keyword);
    const operatorMatched = !operator.trim() || record.operator.includes(operator.trim());
    const date = record.time.slice(0, 10);
    return keywordMatched && operatorMatched && (module === "全部模块" || record.module === module) && (action === "全部类型" || record.action === action) && (result === "全部结果" || record.result === result) && (!startDate || date >= startDate) && (!endDate || date <= endDate);
  });
  const reset = () => { setQuery(""); setOperator(""); setModule("全部模块"); setAction("全部类型"); setResult("全部结果"); setStartDate(""); setEndDate(""); };
  return <><div className="page-heading"><div><h1>操作日志</h1><p>追溯平台管理操作、变更结果与失败原因；日志不可编辑</p></div></div><section className="panel management-panel audit-log-panel"><div className="filters audit-log-filters"><label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="操作人或操作对象"/></div></label><label><span>操作人</span><input value={operator} onChange={(event) => setOperator(event.target.value)} placeholder="输入操作人"/></label><label><span>功能模块</span><select className="select-control filter-select" value={module} onChange={(event) => setModule(event.target.value)}><option>全部模块</option>{modules.map((item) => <option key={item}>{item}</option>)}</select></label><label><span>操作类型</span><select className="select-control filter-select" value={action} onChange={(event) => setAction(event.target.value)}><option>全部类型</option>{actions.map((item) => <option key={item}>{item}</option>)}</select></label><label><span>操作结果</span><select className="select-control filter-select" value={result} onChange={(event) => setResult(event.target.value)}><option>全部结果</option><option>成功</option><option>失败</option></select></label><label className="audit-date-range"><span>时间范围</span><div><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)}/><i>至</i><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)}/></div></label><div className="filter-actions"><button className="primary-button"><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div></div><div className="table-scroll"><table className="audit-log-table"><thead><tr><th>操作时间</th><th>操作人</th><th>功能模块</th><th>操作类型</th><th>操作对象</th><th>操作摘要</th><th>操作结果</th><th>IP / 终端</th><th className="sticky-right">操作</th></tr></thead><tbody>{filtered.map((record) => <tr key={record.id}><td>{record.time}</td><td>{record.operator}</td><td>{record.module}</td><td>{record.action}</td><td>{record.target}</td><td className="audit-summary-cell">{record.summary}</td><td><span className={`audit-result ${record.result === "成功" ? "success" : "failed"}`}>{record.result}</span></td><td>{record.client}</td><td className="sticky-right"><button className="table-action" onClick={() => setSelected(record)}>详情</button></td></tr>)}{!filtered.length && <tr><td colSpan="9"><div className="table-empty-state">当前筛选条件下暂无日志</div></td></tr>}</tbody></table></div><div className="pagination"><span>当前展示 {filtered.length} 条日志</span></div></section>{selected && <AuditLogDetailDrawer record={selected} onClose={() => setSelected(null)}/>}</>;
}

function ManagementPage({ page, onCreate }) {
  const meta = pageMeta[page] || pageMeta.elderly;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("全部状态");
  return (
    <>
      <div className="page-heading"><div><h1>{meta.title}</h1><p>{meta.description}</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/>{meta.add}</button></div>
      <section className="panel management-panel">
        <div className="filters">
          <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="输入名称、编号或关联对象" /></div></label>
          <label><span>所属项目</span><button className="select-button wide">全部项目 <ChevronDown size={14}/></button></label>
          <label><span>状态</span><button className="select-button" onClick={() => setStatus(status === "全部状态" ? "服务中" : "全部状态")}>{status}<ChevronDown size={14}/></button></label>
          <div className="filter-actions"><button className="primary-button"><Search size={15}/>查询</button><button className="secondary-button" onClick={() => {setQuery(""); setStatus("全部状态");}}><RefreshCw size={15}/>重置</button></div>
        </div>
        <div className="table-toolbar"><div><span className="result-count">共 {page === "elderly" ? 286 : 42} 条</span><button className="batch-button">批量操作 <ChevronDown size={14}/></button></div><button className="icon-button" title="刷新"><RefreshCw size={16}/></button></div>
        <div className="table-scroll"><DataTable page={page} query={query}/></div>
        <div className="pagination"><span>共 {page === "elderly" ? 286 : 42} 条数据</span><div><button className="select-button">10 条/页 <ChevronDown size={14}/></button><button className="page-arrow"><ChevronLeft size={15}/></button><button className="page-number active">1</button><button className="page-number">2</button><button className="page-number">3</button><button className="page-arrow"><ChevronRight size={15}/></button></div></div>
      </section>
    </>
  );
}

const careScriptPreviewVariables = (condition) => ({ 老人称呼: "妈妈", 子女称呼: "阿强", 城市: "伦敦", 天气: condition?.name || "", 温度: "18℃" });

function CareScriptManagementPage({ scripts, onEdit, onToggle }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("全部状态");
  const [toggleTarget, setToggleTarget] = useState(null);
  const rows = weatherConditionCatalog.filter((condition) => condition.configurable).map((condition) => ({
    ...condition,
    script: careScriptMockApi.getByCondition(scripts, condition.code),
  })).filter((item) => {
    const keyword = query.trim().toLowerCase();
    const conditionKeywords = item.conditions.map((condition) => `${condition.text}${condition.code}`).join("");
    const matchesKeyword = !keyword || `${item.name}${conditionKeywords}${item.script?.template || ""}`.toLowerCase().includes(keyword);
    const rowStatus = item.script?.status || "未配置";
    return matchesKeyword && (status === "全部状态" || rowStatus === status);
  });

  return <>
    <div className="page-heading"><div><h1>天气关怀话术</h1><p>维护老人发给子女的天气关怀话术；相近天气按天气代码归为一组。</p></div></div>
    <section className="panel management-panel care-script-panel">
      <div className="filters care-script-filters">
        <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="话术分组、天气名称、代码或话术内容"/></div></label>
        <label><span>状态</span><select className="select-control filter-select" value={status} onChange={(event) => setStatus(event.target.value)}><option>全部状态</option><option>启用</option><option>停用</option></select></label>
        <div className="filter-actions"><button className="primary-button"><Search size={15}/>查询</button><button className="secondary-button" onClick={() => { setQuery(""); setStatus("全部状态"); }}><RefreshCw size={15}/>重置</button></div>
      </div>
      <div className="table-scroll"><table className="care-script-table"><colgroup><col className="care-group-column"/><col className="care-weather-column"/><col className="care-copy-column"/><col className="care-preview-column"/><col className="care-status-column"/><col className="care-update-column"/><col className="care-action-column"/></colgroup><thead><tr><th>话术分组</th><th>包含天气</th><th>当前话术</th><th>变量预览</th><th>状态</th><th>最后更新</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {rows.map((item) => <tr key={item.code}><td><div className="care-weather-cell"><span><CloudSun size={17}/></span><div><b>{item.name}</b><small>{item.description}</small></div></div></td><td><ExpandableTagList items={item.conditions} className="weather-condition-list"/></td><td>{item.script ? <p className="care-script-copy">{item.script.template}</p> : <span className="muted-value">系统话术待补全</span>}</td><td>{item.script ? <p className="care-script-preview-text">{careScriptMockApi.renderTemplate(item.script.template, careScriptPreviewVariables(item))}</p> : "—"}</td><td>{item.script?.builtIn ? <StatusTag>内置兜底</StatusTag> : item.script ? <StatusTag>{item.script.status}</StatusTag> : <StatusTag>待补全</StatusTag>}</td><td>{item.script ? <div className="stacked-cell"><b>{item.script.updatedAt}</b><small>{item.script.operator}</small></div> : "—"}</td><td className="sticky-right">{item.script?.builtIn ? <span className="muted-value">系统内置</span> : item.script ? <><button className="table-action" onClick={() => onEdit(item, item.script)}>编辑</button><button className={`table-action ${item.script.status === "启用" ? "danger-text" : ""}`} onClick={() => item.script.status === "启用" ? setToggleTarget(item) : onToggle(item.script.weatherCode)}>{item.script.status === "启用" ? "停用" : "启用"}</button></> : <span className="muted-value">系统待补全</span>}</td></tr>)}
        {!rows.length && <tr><td colSpan="7"><div className="empty-table-state">没有符合条件的天气关怀话术</div></td></tr>}
      </tbody></table></div>
      <div className="pagination"><span>当前展示 {rows.length} 个话术分组</span></div>
    </section>
    {toggleTarget && <AdminConfirm title={`停用“${toggleTarget.name}”天气关怀话术？`} description="停用后，该分组包含的天气代码将不再生成或匹配话术。" confirmLabel="确认停用" onClose={() => setToggleTarget(null)} onConfirm={() => { onToggle(toggleTarget.script.weatherCode); setToggleTarget(null); }}/>}
  </>;
}

function CareScriptDrawer({ condition, availableConditions = [], record, onClose, onSave }) {
  const selectableConditions = availableConditions.length ? availableConditions : condition ? [condition] : [];
  const [selectedCode, setSelectedCode] = useState(condition?.code || selectableConditions[0]?.code || "");
  const [form, setForm] = useState({ template: record?.template || "", status: record?.status || "启用" });
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedCondition = record ? condition : selectableConditions.find((item) => item.code === selectedCode) || selectableConditions[0];
  const variables = ["{老人称呼}", "{子女称呼}", "{城市}", "{天气}", "{温度}"];
  const preview = careScriptMockApi.renderTemplate(form.template, careScriptPreviewVariables(selectedCondition));
  const appendVariable = (variable) => setForm((current) => ({ ...current, template: `${current.template}${variable}` }));
  const save = async () => {
    const template = form.template.trim();
    setSaveError("");
    if (!selectedCondition) {
      setError("请选择天气场景");
      return;
    }
    if (!template) {
      setError("请输入天气关怀话术");
      return;
    }
    if (template.length > 160) {
      setError("天气关怀话术最多 160 个字符");
      return;
    }
    setSaving(true);
    try {
      const result = await onSave(selectedCondition, { ...form, template }, record);
      if (result?.ok === false) {
        setSaveError(result.message || "保存失败，已保留当前填写内容，请重试");
        return;
      }
      onClose();
    } catch {
      setSaveError("保存失败，已保留当前填写内容，请重试");
    } finally {
      setSaving(false);
    }
  };

  return <AdminDrawer title={record ? "编辑天气关怀话术" : "新增天气关怀话术"} ariaLabel={record ? `编辑${condition.name}天气关怀话术` : "新增天气关怀话术"} className="care-script-drawer" onClose={onClose} footer={<><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={saving} onClick={save}>{saving ? "保存中..." : record ? "保存修改" : "保存话术"}</button></>}>
      <div className="form-section care-script-form">
        <h3>话术内容</h3>
        {!record && <label><span>天气场景 *</span><select className="select-control form-select-native" value={selectedCondition?.code || ""} onChange={(event) => { setSelectedCode(event.target.value); setError(""); setSaveError(""); }}>{selectableConditions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select><small className="field-help">仅显示尚未配置话术的系统归一化场景。</small>{error === "请选择天气场景" && <small className="field-error">{error}</small>}</label>}
        <div className="care-condition-card"><span><CloudSun size={20}/></span><div><b>{selectedCondition?.name}</b><small>{selectedCondition?.description}</small><div className="weather-condition-inline">{selectedCondition?.conditions?.map((item) => <span key={item.code}>{item.text} {item.code}</span>)}</div></div><StatusTag>{record ? "已配置" : "待配置"}</StatusTag></div>
        <label><span>天气关怀话术 *</span><textarea rows="6" value={form.template} onChange={(event) => { setForm((current) => ({ ...current, template: event.target.value })); setError(""); setSaveError(""); }} placeholder="请输入该天气分组匹配后展示的话术"/><small className="field-help">用老人对孩子说话的口吻，只表达牵挂和祝福，不加入行动建议或要求。</small>{error && error !== "请选择天气场景" && <small className="field-error">{error}</small>}</label>
        <div className="care-variable-list"><span>可用变量</span><div>{variables.map((variable) => <button type="button" key={variable} onClick={() => appendVariable(variable)}>{variable}</button>)}</div></div>
        <div className="care-script-preview"><span>变量预览</span><p>{preview || "输入话术后将在这里展示替换变量后的效果"}</p><small>预览值：妈妈、阿强、伦敦、{selectedCondition?.name}、18℃</small></div>
        <label><span>启用状态 *</span><div className="strategy-enable-options"><button type="button" className={form.status === "启用" ? "active" : ""} onClick={() => setForm((current) => ({ ...current, status: "启用" }))}><b>启用</b><small>老人端可按天气情况匹配展示</small></button><button type="button" className={form.status === "停用" ? "active" : ""} onClick={() => setForm((current) => ({ ...current, status: "停用" }))}><b>停用</b><small>不再生成新的天气话术</small></button></div></label>
      </div>
      {saveError && <div className="reminder-feedback error" role="alert"><span><AlertTriangle size={16}/></span>{saveError}</div>}
  </AdminDrawer>;
}

function FamilyAlbumBatchManagementPage({ batches, elderlyRecords, relatives, onViewBatch }) {
  const initialFilters = { elderlyId: "全部老人", relativeId: "全部子女", categoryNameSnapshot: "全部分类", contentType: "全部内容类型", date: "", publishStatus: "全部发布状态", syncStatus: "全部同步状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const categorySnapshots = [...new Set(batches.map((batch) => batch.categoryNameSnapshot).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const rows = batches.map((batch) => ({
    ...batch,
    mediaCount: batch.photoCount + batch.videoCount,
    elderly: elderlyRecords.find((item) => item.id === batch.elderlyId),
    uploader: relatives.find((item) => item.id === batch.uploaderId),
  })).filter((batch) => (
    (filters.elderlyId === "全部老人" || batch.elderlyId === filters.elderlyId)
    && (filters.relativeId === "全部子女" || batch.uploaderId === filters.relativeId)
    && (filters.categoryNameSnapshot === "全部分类" || batch.categoryNameSnapshot === filters.categoryNameSnapshot)
    && (filters.contentType === "全部内容类型" || batch.contentType === filters.contentType)
    && (!filters.date || batch.uploadedAt.startsWith(filters.date))
    && (filters.publishStatus === "全部发布状态" || batch.publishStatus === filters.publishStatus)
    && (filters.syncStatus === "全部同步状态" || batch.syncStatus === filters.syncStatus)
  ));
  const resetFilters = () => { setDraftFilters(initialFilters); setFilters(initialFilters); };
  const syncedCount = batches.filter((batch) => batch.syncStatus === "已同步").length;
  const failedCount = batches.filter((batch) => ["同步失败", "部分失败", "未入队"].includes(batch.syncStatus)).length;
  const viewedCount = batches.filter((batch) => batch.firstViewedAt).length;
  const totalPhotos = batches.reduce((sum, batch) => sum + batch.photoCount, 0);
  const totalVideos = batches.reduce((sum, batch) => sum + batch.videoCount, 0);
  const totalMedia = totalPhotos + totalVideos;

  return <>
    <div className="page-heading"><div><h1>家庭相册</h1><p>查看子女上传的照片和视频批次、分类快照、送达状态与老人互动结果</p></div></div>
    <div className="album-overview-grid">
      <div><span>上传批次</span><b>{batches.length}</b><small>共 {totalMedia} 个影像 · 照片 {totalPhotos} · 视频 {totalVideos}</small></div>
      <div><span>已同步批次</span><b>{syncedCount}</b><small>已送达老人端家庭相册</small></div>
      <div><span>同步异常</span><b className={failedCount ? "danger" : ""}>{failedCount}</b><small>等待自动重试或技术排查</small></div>
      <div><span>老人已查看</span><b>{viewedCount}</b><small>按批次记录首次查看时间</small></div>
    </div>
    <section className="panel album-management-panel">
      <div className="filters album-batch-filters">
        <label><span>接收老人</span><select className="select-control filter-select" value={draftFilters.elderlyId} onChange={(event) => setDraftFilters((current) => ({ ...current, elderlyId: event.target.value }))}><option>全部老人</option>{elderlyRecords.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label><span>上传子女</span><select className="select-control filter-select" value={draftFilters.relativeId} onChange={(event) => setDraftFilters((current) => ({ ...current, relativeId: event.target.value }))}><option>全部子女</option>{relatives.filter((item) => item.links.length).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label><span>相册分类</span><select className="select-control filter-select" value={draftFilters.categoryNameSnapshot} onChange={(event) => setDraftFilters((current) => ({ ...current, categoryNameSnapshot: event.target.value }))}><option>全部分类</option>{categorySnapshots.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <label><span>内容类型</span><select className="select-control filter-select" value={draftFilters.contentType} onChange={(event) => setDraftFilters((current) => ({ ...current, contentType: event.target.value }))}><option>全部内容类型</option><option>仅照片</option><option>仅视频</option><option>照片和视频</option></select></label>
        <label className="album-date-filter"><span>上传日期</span><div className="album-date-control"><CalendarDays size={15}/><input aria-label="上传日期" type="date" value={draftFilters.date} onChange={(event) => setDraftFilters((current) => ({ ...current, date: event.target.value }))}/></div></label>
        <label><span>发布状态</span><select className="select-control filter-select" value={draftFilters.publishStatus} onChange={(event) => setDraftFilters((current) => ({ ...current, publishStatus: event.target.value }))}><option>全部发布状态</option><option>已发布</option><option>已撤回</option><option>发布失败</option></select></label>
        <label><span>同步状态</span><select className="select-control filter-select" value={draftFilters.syncStatus} onChange={(event) => setDraftFilters((current) => ({ ...current, syncStatus: event.target.value }))}><option>全部同步状态</option><option>待同步</option><option>同步中</option><option>已同步</option><option>部分失败</option><option>同步失败</option><option>未入队</option><option>已撤回</option></select></label>
        <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={resetFilters}><RefreshCw size={15}/>重置</button></div>
      </div>
      <div className="table-toolbar"><div><span className="result-count">共 {batches.length} 个上传批次</span><span className="toolbar-hint">相册分类由子女端随批次提交，后台按分类名称快照筛选与展示</span></div></div>
      <div className="table-scroll"><table className="family-album-batch-table"><thead><tr><th>上传子女</th><th>接收老人</th><th>相册分类</th><th>内容类型</th><th>照片数量</th><th>视频数量</th><th>影像总数</th><th>上传时间</th><th>发布状态</th><th>同步状态</th><th>首次查看时间</th><th>已喜欢影像</th><th>最后喜欢时间</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {rows.map((batch) => <tr key={batch.id}><td><div className="stacked-cell"><b>{batch.uploader?.name || "账号已移除"}</b><small>{batch.uploader?.phone || "—"}</small></div></td><td><div className="stacked-cell"><b>{batch.elderly?.name || "档案已移除"}</b><small>{batch.elderly?.project || "—"}</small></div></td><td><div className="stacked-cell"><b>{batch.categoryNameSnapshot || "未分类"}</b><small>子女端提交快照</small></div></td><td><StatusTag>{batch.contentType}</StatusTag></td><td><b>{batch.photoCount} 张</b></td><td><b>{batch.videoCount} 个</b></td><td><b>{batch.mediaCount} 个</b></td><td>{batch.uploadedAt}</td><td><StatusTag>{batch.publishStatus}</StatusTag></td><td><div className="stacked-cell"><StatusTag>{batch.syncStatus}</StatusTag><small>{batch.syncError || `${batch.successCount}/${batch.mediaCount} 成功`}</small></div></td><td>{batch.firstViewedAt || "尚未查看"}</td><td><b>{batch.likedMediaCount} 个</b></td><td>{batch.lastLikedAt || "尚无喜欢记录"}</td><td className="sticky-right"><button className="table-action" onClick={() => onViewBatch(batch)}>详情</button></td></tr>)}
        {!rows.length && <tr><td colSpan="14"><div className="empty-table-state">暂无符合条件的上传批次</div></td></tr>}
      </tbody></table></div>
      <div className="pagination"><span>当前展示 {rows.length} 个批次</span></div>
    </section>
  </>;
}

function FamilyAlbumBatchDetailDrawer({ batch, elderly, uploader, onClose }) {
  const mediaCount = batch.photoCount + batch.videoCount;
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer family-album-batch-detail-drawer" role="dialog" aria-modal="true" aria-label="家庭影像批次详情"><header><div><h2>上传批次详情</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body">
    <section className="detail-section"><h3>批次与关系</h3><div className="info-grid"><div><span>上传子女</span><b>{uploader?.name || "账号已移除"}</b></div><div><span>接收老人</span><b>{elderly?.name || "档案已移除"}</b></div><div><span>相册分类</span><b>{batch.categoryNameSnapshot || "未分类"}</b></div><div><span>内容类型</span><StatusTag>{batch.contentType}</StatusTag></div><div><span>照片数量</span><b>{batch.photoCount} 张</b></div><div><span>视频数量</span><b>{batch.videoCount} 个</b></div><div><span>影像总数</span><b>{mediaCount} 个</b></div><div><span>上传时间</span><b>{batch.uploadedAt}</b></div><div><span>关系状态</span><StatusTag>{batch.relationStatus}</StatusTag></div><div className="full"><span>附言情况</span><b>{batch.hasMessage ? "有附言（正文不展示）" : "无附言"}</b></div></div></section>
    <section className="detail-section"><h3>发布与同步</h3><div className="info-grid"><div><span>发布状态</span><StatusTag>{batch.publishStatus}</StatusTag></div><div><span>同步状态</span><StatusTag>{batch.syncStatus}</StatusTag></div><div><span>同步结果</span><b>{batch.successCount} 个成功 / {batch.failedCount} 个失败</b></div><div><span>最近同步</span><b>{batch.lastSyncAt}</b></div>{batch.syncError && <div className="full"><span>异常原因</span><b className="danger-text">{batch.syncError}</b></div>}</div></section>
    <section className="detail-section"><h3>老人互动</h3><div className="info-grid"><div><span>首次查看时间</span><b>{batch.firstViewedAt || "尚未查看"}</b></div><div><span>已喜欢影像数量</span><b>{batch.likedMediaCount} 个</b></div><div><span>最后喜欢时间</span><b>{batch.lastLikedAt || "尚无喜欢记录"}</b></div><div><span>历史互动保留</span><b>是</b></div></div></section>
    {batch.withdrawnAt && <section className="detail-section"><h3>历史状态记录</h3><div className="info-grid"><div><span>记录人</span><b>{batch.withdrawnBy}</b></div><div><span>记录时间</span><b>{batch.withdrawnAt}</b></div><div className="full"><span>状态说明</span><b>{batch.withdrawalReason}</b></div></div></section>}
    <div className="form-tip"><ShieldCheck size={18}/><div><b>家庭隐私保护</b><p>后台仅记录影像数量、同步和互动结果；不展示照片、不播放视频、不展示缩略图或视频封面，也不展示附言正文。后台不能代替老人查看、播放或喜欢影像。</p></div></div>
  </div><footer><button className="secondary-button" onClick={onClose}>关闭</button></footer></aside></div>;
}

function WeatherLocationSummary({ location, query }) {
  const completeness = getWeatherLocationCompleteness(location);
  return <div className="weather-location-summary">
    <div className="weather-location-summary-head"><div><span><MapPin size={17}/></span><div><b>{formatWeatherLocation(location)}</b><small>{location?.timezone || "IANA 时区待完善"}</small></div></div><StatusTag>{location?.status || "待完善"}</StatusTag></div>
    <div className="weather-location-progress"><div><span style={{ width: `${completeness}%` }}/></div><b>{completeness}%</b></div>
    {location?.invalidReason && <p className="weather-location-warning"><AlertTriangle size={15}/>{location.invalidReason}</p>}
    <div className="weather-location-meta"><span>来源：{location?.source || "尚未设置"}</span><span>更新：{location?.updatedAt || "—"}</span><span>同步：{location?.syncStatus || "待同步"}</span><span>天气：{query?.status || (location?.status === "有效" ? "尚未查询" : "不可查询")}</span></div>
  </div>;
}

function WeatherLocationManagementPage({ integrations, onView }) {
  const initialFilters = { query: "", accessStatus: "全部接入状态", queryStatus: "全部查询状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const rows = integrations.filter((item) => {
    const keyword = filters.query.trim().toLowerCase();
    const matchesKeyword = !keyword || [item.countryName, item.countryCode, item.coverage, item.interfaceKey, item.interfaceMode].join(" ").toLowerCase().includes(keyword);
    const matchesAccess = filters.accessStatus === "全部接入状态" || item.accessStatus === filters.accessStatus;
    const matchesQuery = filters.queryStatus === "全部查询状态" || item.queryStatus === filters.queryStatus;
    return matchesKeyword && matchesAccess && matchesQuery;
  });
  const connectedCount = integrations.filter((item) => item.accessStatus === "已接入").length;
  const normalCount = integrations.filter((item) => item.queryStatus === "正常").length;
  const cachedCount = integrations.filter((item) => item.queryStatus === "使用缓存").length;
  const pendingCount = integrations.filter((item) => item.accessStatus === "待接入").length;
  return <>
    <div className="page-heading"><div><h1>天气位置</h1><p>按国家和地区维护天气接口接入，不展示个人地址或个人同步记录</p></div></div>
    <div className="weather-overview-grid">
      <div><span>区域配置</span><b>{integrations.length}</b><small>当前按国家 / 地区归集</small></div>
      <div><span>已接入</span><b>{connectedCount}</b><small>可进入天气查询链路</small></div>
      <div><span>查询正常</span><b>{normalCount}</b><small>{cachedCount} 个区域当前使用缓存</small></div>
      <div><span>待接入</span><b className={pendingCount ? "warning" : ""}>{pendingCount}</b><small>暂不提供天气查询</small></div>
    </div>
    <section className="panel management-panel weather-management-panel">
      <div className="filters weather-location-filters">
        <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} placeholder="国家、地区或接口标识"/></div></label>
        <label><span>接入状态</span><select className="select-control filter-select" value={draftFilters.accessStatus} onChange={(event) => setDraftFilters((current) => ({ ...current, accessStatus: event.target.value }))}><option>全部接入状态</option><option>已接入</option><option>待接入</option><option>已停用</option></select></label>
        <label><span>查询状态</span><select className="select-control filter-select" value={draftFilters.queryStatus} onChange={(event) => setDraftFilters((current) => ({ ...current, queryStatus: event.target.value }))}><option>全部查询状态</option><option>正常</option><option>使用缓存</option><option>查询失败</option><option>不可查询</option></select></label>
        <div className="filter-actions"><button className="primary-button" onClick={() => setFilters(draftFilters)}><Search size={15}/>查询</button><button className="secondary-button" onClick={() => { setDraftFilters(initialFilters); setFilters(initialFilters); }}><RefreshCw size={15}/>重置</button></div>
      </div>
      <div className="table-toolbar"><div><span className="result-count">共 {rows.length} 个区域</span><span className="toolbar-hint">展示各区域天气服务的接入与缓存状态</span></div></div>
      <div className="table-scroll"><table className="weather-location-table weather-region-table"><thead><tr><th>国家 / 地区</th><th>接入范围</th><th>天气接口</th><th>关联标准位置</th><th>接入状态</th><th>查询状态</th><th>最近检测</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}><td><div className="weather-region-cell"><span>{row.countryCode}</span><div><b>{row.countryName}</b><small>{row.granularity}</small></div></div></td><td>{row.coverage}</td><td><div className="stacked-cell"><b>{row.interfaceMode}</b><small>{row.interfaceKey}</small></div></td><td>{row.linkedLocationCount} 个</td><td><StatusTag>{row.accessStatus}</StatusTag></td><td><div className="stacked-cell"><StatusTag>{row.queryStatus}</StatusTag><small>{row.cacheStatus}</small></div></td><td><div className="stacked-cell"><b>{row.lastCheckedAt}</b><small>最近成功 {row.lastSuccessAt}</small></div></td><td className="sticky-right"><button className="table-action" onClick={() => onView(row)}>详情</button></td></tr>)}
        {!rows.length && <tr><td colSpan="8"><div className="empty-table-state">暂无符合条件的区域接入记录</div></td></tr>}
      </tbody></table></div>
      <div className="pagination"><span>当前展示 {rows.length} 个国家 / 地区</span></div>
    </section>
  </>;
}

function WeatherRegionIntegrationDrawer({ integration, onClose }) {
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer weather-location-drawer weather-region-drawer" role="dialog" aria-modal="true" aria-label="区域天气接入详情"><header><div><h2>区域天气接入详情</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body">
    <div className="weather-region-hero"><span><CloudSun size={22}/></span><div><h3>{integration.countryName}</h3><p>{integration.coverage} · {integration.granularity}</p></div><StatusTag>{integration.accessStatus}</StatusTag></div>
    <section className="detail-section"><h3>接入配置</h3><div className="info-grid"><div><span>区域配置 ID</span><b>{integration.id}</b></div><div><span>国家 / 地区代码</span><b>{integration.countryCode}</b></div><div><span>接入范围</span><b>{integration.coverage}</b></div><div><span>配置颗粒度</span><b>{integration.granularity}</b></div><div><span>接口模式</span><b>{integration.interfaceMode}</b></div><div><span>接口标识</span><b>{integration.interfaceKey}</b></div><div><span>关联标准位置</span><b>{integration.linkedLocationCount} 个</b></div><div><span>接入状态</span><StatusTag>{integration.accessStatus}</StatusTag></div></div></section>
    <section className="detail-section"><h3>技术诊断</h3><div className="info-grid"><div><span>查询状态</span><StatusTag>{integration.queryStatus}</StatusTag></div><div><span>缓存状态</span><StatusTag>{integration.cacheStatus}</StatusTag></div><div><span>最近检测</span><b>{integration.lastCheckedAt}</b></div><div><span>最近成功</span><b>{integration.lastSuccessAt}</b></div><div className="full"><span>诊断说明</span><b>{integration.message}</b></div></div></section>
    <div className="form-tip"><ShieldCheck size={18}/><div><b>区域接入口径</b><p>本页按国家 / 地区维护天气服务接入。老人和亲属的具体常住地址仍在各自档案中维护，不在这里逐人展示。</p></div></div>
  </div><footer><button className="secondary-button" onClick={onClose}>关闭</button></footer></aside></div>;
}

function RelativeWeatherLocationDrawer({ account, location, onClose, onSave }) {
  const [form, setForm] = useState({ countryCode: location?.countryCode || "", regionCode: location?.regionCode || "", cityCode: location?.cityCode || "" });
  const country = weatherLocationCatalog.find((item) => item.code === form.countryCode);
  const region = country?.regions.find((item) => item.code === form.regionCode);
  const city = region?.cities.find((item) => item.code === form.cityCode);
  const updateCountry = (countryCode) => setForm({ countryCode, regionCode: "", cityCode: "" });
  const updateRegion = (regionCode) => setForm((current) => ({ ...current, regionCode, cityCode: "" }));
  return <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer weather-location-edit-drawer" role="dialog" aria-modal="true" aria-label="维护亲属天气位置"><header><div><h2>维护亲属天气位置</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body"><div className="form-section"><h3>常住位置</h3>
    <label><span>国家 / 地区 *</span><select className="select-control form-select-native" value={form.countryCode} onChange={(event) => updateCountry(event.target.value)}><option value="">请选择国家 / 地区</option>{weatherLocationCatalog.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
    <label><span>行政区 *</span><select className="select-control form-select-native" value={form.regionCode} disabled={!country} onChange={(event) => updateRegion(event.target.value)}><option value="">请选择行政区</option>{country?.regions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
    <label><span>城市 *</span><select className="select-control form-select-native" value={form.cityCode} disabled={!region} onChange={(event) => setForm((current) => ({ ...current, cityCode: event.target.value }))}><option value="">请选择城市</option>{region?.cities.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
    {city && <div className="resolved-location-preview"><MapPin size={18}/><div><b>{city.name} · {region.name} · {country.name}</b><small>{city.latitude}, {city.longitude} · {city.timezone}</small></div></div>}
  </div><div className="form-tip"><ShieldCheck size={18}/><div><b>位置维护规则</b><p>城市必须通过国家和行政区逐级选择，保存后自动带入经纬度与 IANA 时区；后台不允许编辑天气事实。</p></div></div></div><footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={!city} onClick={() => onSave(weatherMockApi.resolveSelection(form.countryCode, form.regionCode, form.cityCode))}>保存位置</button></footer></aside></div>;
}

function RelativeArchivePage({ accounts, elderlyRecords, weatherLocations, showCommunity = false, onOpen }) {
  const initialFilters = { query: "", project: "全部项目", relationStatus: "全部关联状态" };
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const projectOptions = ["全部项目", ...new Set(elderlyRecords.map((record) => record.project).filter(Boolean))];
  const rows = accounts.map((account) => ({
    ...account,
    weatherLocation: weatherMockApi.getLocation(weatherLocations, "亲属", account.id),
    linkedElderly: account.links.map((link) => ({
      ...link,
      elderly: elderlyRecords.find((record) => record.id === link.elderlyId),
    })).filter((link) => link.elderly),
  })).filter((account) => {
    const keyword = filters.query.trim().toLowerCase();
    const relationStatus = account.linkedElderly.length ? "已关联" : "未关联";
    const matchesKeyword = !keyword || [
      account.name,
      account.phone,
      account.weatherLocation?.cityName,
      account.weatherLocation?.countryName,
      ...account.linkedElderly.flatMap((link) => [link.elderly.name, link.elderly.phone, link.elderly.project, link.relation]),
    ].some((field) => `${field || ""}`.toLowerCase().includes(keyword));
    const matchesProject = filters.project === "全部项目" || account.linkedElderly.some((link) => link.elderly.project === filters.project);
    return matchesKeyword && matchesProject && (filters.relationStatus === "全部关联状态" || relationStatus === filters.relationStatus);
  });
  const search = () => setFilters(draftFilters);
  const reset = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
  };

  return (
    <>
      <div className="page-heading"><div><h1>亲属档案</h1><p>查看所有手机号注册用户及其关联的老人</p></div></div>
      <section className="panel management-panel relative-archive-panel">
        <div className="filters relative-archive-filters">
          <label><span>关键字</span><div className="input-wrap"><Search size={16}/><input value={draftFilters.query} onChange={(event) => setDraftFilters((current) => ({ ...current, query: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") search(); }} placeholder="亲属姓名、手机号或老人姓名"/></div></label>
          <label><span>所属项目</span><select className="select-control filter-select wide" value={draftFilters.project} onChange={(event) => setDraftFilters((current) => ({ ...current, project: event.target.value }))}>{projectOptions.map((project) => <option key={project}>{project}</option>)}</select></label>
          <label><span>关联状态</span><select className="select-control filter-select" value={draftFilters.relationStatus} onChange={(event) => setDraftFilters((current) => ({ ...current, relationStatus: event.target.value }))}><option>全部关联状态</option><option>已关联</option><option>未关联</option></select></label>
          <div className="filter-actions"><button className="primary-button" onClick={search}><Search size={15}/>查询</button><button className="secondary-button" onClick={reset}><RefreshCw size={15}/>重置</button></div>
        </div>
        <div className="table-scroll">
          <table className="relative-archive-table">
            <thead><tr><th>注册用户</th><th>注册手机</th>{showCommunity && <th>所属社区</th>}<th>关联老人</th><th>常住地址</th><th>关联状态</th><th>注册时间</th><th>最近登录</th><th>账号状态</th><th className="sticky-right">操作</th></tr></thead>
            <tbody>
              {rows.map((account) => (
                <tr key={account.id}>
                  <td><div className="relative-user-cell"><span>{account.name.slice(-1)}</span><b>{account.name}</b></div></td>
                  <td>{account.phone}</td>
                  {showCommunity && <td>{account.linkedElderly.length ? [...new Set(account.linkedElderly.map((link) => link.elderly.community || link.elderly.project).filter(Boolean))].join("、") : "未归属社区"}</td>}
                  <td>
                    {account.linkedElderly.length ? (
                      <div className="relative-link-list">
                        {account.linkedElderly.map((link) => <div className="relative-link-row" key={`${account.id}-${link.elderly.id}`}><b>{link.elderly.name}</b><span>{link.relation}</span></div>)}
                      </div>
                    ) : <span className="relative-empty-link">尚未关联老人</span>}
                  </td>
                  <td><b>{formatWeatherLocation(account.weatherLocation)}</b></td>
                  <td><StatusTag>{account.linkedElderly.length ? "已关联" : "未关联"}</StatusTag></td>
                  <td>{account.registeredAt}</td>
                  <td>{account.lastActive}</td>
                  <td><StatusTag>{account.status}</StatusTag></td>
                  <td className="sticky-right"><button className="table-action" onClick={() => onOpen(account)}>详情</button></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={showCommunity ? 10 : 9}><div className="empty-table-state">没有符合条件的注册用户</div></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pagination"><span>当前展示 {rows.length} 条数据</span></div>
      </section>
    </>
  );
}

function RelativeDetailDrawer({ account, elderlyRecords, weatherLocation, onClose, onOpenElderly }) {
  const [tab, setTab] = useState("profile");
  const linkedElderly = account.links.map((link) => ({
    ...link,
    elderly: elderlyRecords.find((record) => record.id === link.elderlyId),
  })).filter((link) => link.elderly);
  const relationshipSummary = [...new Set(linkedElderly.map((link) => link.relation).filter(Boolean))].join("、") || "暂无关联关系";

  return (
    <div className="drawer-layer"><button className="drawer-backdrop" aria-label="关闭亲属档案详情" onClick={onClose}/><aside className="drawer record-detail-drawer relative-record-detail-drawer" role="dialog" aria-modal="true" aria-label="亲属档案详情">
      <header><h2>亲属档案详情</h2><button className="icon-button" aria-label="关闭" onClick={onClose}><X size={19}/></button></header>
      <div className="drawer-body">
      <ArchiveSubjectSummary name={account.name} details={[maskPhone(account.phone), relationshipSummary, `已关联 ${linkedElderly.length} 位老人`]}/>
      <div className="detail-tabs relative-detail-tabs">
        <button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>基本资料</button>
        <button className={tab === "elderly" ? "active" : ""} onClick={() => setTab("elderly")}>关联老人 <span>{linkedElderly.length}</span></button>
      </div>
      {tab === "profile" && (
        <div className="relative-detail-grid relative-detail-grid-single">
          <section className="panel relative-detail-section">
            <header><div><h3>账号资料</h3></div></header>
            <div className="info-grid">
              <div><span>亲属姓名</span><b>{account.name}</b></div>
              <div><span>注册手机</span><b>{account.phone}</b></div>
              <div><span>注册时间</span><b>{account.registeredAt}</b></div>
              <div><span>最近登录</span><b>{account.lastActive}</b></div>
              <div><span>账号状态</span><StatusTag>{account.status}</StatusTag></div>
              <div><span>关联老人</span><b>{linkedElderly.length} 位</b></div>
              <div className="full"><span>常住地址</span><b>{formatWeatherLocation(weatherLocation)}</b></div>
            </div>
          </section>
        </div>
      )}
      {tab === "elderly" && (
        <section className="panel relative-detail-section relative-elderly-section">
          <header><div><h3>关联老人</h3></div><span>共 {linkedElderly.length} 位</span></header>
          <div className="table-scroll">
            <table className="relative-detail-table">
              <thead><tr><th>老人信息</th><th>亲属关系</th><th>居住地址</th><th>关联状态</th><th>操作</th></tr></thead>
              <tbody>
                {linkedElderly.map((link) => <tr key={link.elderly.id}><td><div className="elderly-name-cell"><span className="person-avatar">{link.elderly.name.slice(-1)}</span><span><b>{link.elderly.name}</b><small>{link.elderly.gender} · {link.elderly.age} 岁</small></span></div></td><td><span className="relative-relation-tag">{link.relation}</span></td><td><ElderlyAddress record={link.elderly}/></td><td><StatusTag>已关联</StatusTag></td><td><button className="table-action" onClick={() => onOpenElderly(link.elderly)}>详情</button></td></tr>)}
                {!linkedElderly.length && <tr><td colSpan="5"><div className="empty-table-state">该用户尚未关联老人</div></td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
      </div>
      <footer><button className="secondary-button" onClick={onClose}>关闭</button></footer>
    </aside></div>
  );
}

function CreateDrawer({ page, onClose }) {
  const meta = pageMeta[page] || pageMeta.elderly;
  return <div className="drawer-layer" role="presentation"><button className="drawer-backdrop" aria-label="关闭" onClick={onClose}/><aside className="drawer" role="dialog" aria-modal="true" aria-label={meta.add}><header><div><h2>{meta.add}</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></header><div className="drawer-body"><div className="form-section"><h3>基础信息</h3><label><span>名称 *</span><input placeholder={`请输入${meta.add.replace(/新增|新建|发布|录入|上传|创建/, "") || "名称"}`}/></label><label><span>所属项目 *</span><button className="select-button form-select">请选择项目 <ChevronDown size={14}/></button></label><div className="form-row"><label><span>负责人</span><input placeholder="请输入负责人"/></label><label><span>联系电话</span><input placeholder="请输入联系电话"/></label></div><label><span>备注</span><textarea placeholder="请输入补充说明" rows="4"/></label></div><div className="form-tip"><ShieldCheck size={18}/><div><b>数据范围说明</b><p>保存后仅对当前账号授权的项目和老人范围生效。</p></div></div></div><footer><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" onClick={onClose}>保存</button></footer></aside></div>;
}

export function App() {
  const acceptanceParams = new URLSearchParams(window.location.search);
  const acceptanceMode = import.meta.env.DEV && acceptanceParams.has("acceptance");
  const serviceDemoMode = acceptanceParams.has("acceptance");
  const componentCenterMode = acceptanceMode && acceptanceParams.has("component-center");
  const [platformMode, setPlatformMode] = useState("community");
  const [active, setActive] = useState("overview");
  const [overviewScenario, setOverviewScenario] = useState(() => acceptanceMode ? "demo" : "normal");
  const [platformOverviewScenario, setPlatformOverviewScenario] = useState(() => acceptanceMode ? "complete" : "normal");
  const [recommendationScenario, setRecommendationScenario] = useState("normal");
  const [serviceRecordScenario, setServiceRecordScenario] = useState("normal");
  const [elderlyScenario, setElderlyScenario] = useState("normal");
  const [communityActivityScenario, setCommunityActivityScenario] = useState("normal");
  const [communityContentScenario, setCommunityContentScenario] = useState("normal");
  const [tabletDetailScenario, setTabletDetailScenario] = useState("normal");
  const [communityUsageView, setCommunityUsageView] = useState({ type: "activity", period: "today", scenario: "normal" });
  const [leisureEntertainmentScenario, setLeisureEntertainmentScenario] = useState("normal");
  const [leisureEntertainmentDirty, setLeisureEntertainmentDirty] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const [acceptanceResetSignal, setAcceptanceResetSignal] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [elderlyRecords, setElderlyRecords] = useState(() => {
    try {
      const savedRecords = window.localStorage.getItem("u2g-elderly-records");
      const records = savedRecords ? JSON.parse(savedRecords) : elderlyRows;
      return records.map((record) => ({
        ...record,
        projectId: record.projectId || elderlyRows.find((preset) => preset.id === record.id)?.projectId || "",
        packageType: record.packageType || "unconfigured",
        ...(record.community ? { project: record.community } : {}),
      }));
    } catch {
      return elderlyRows;
    }
  });
  const [projects, setProjects] = useState(() => {
    try {
      const savedProjects = window.localStorage.getItem("u2g-projects");
      if (!savedProjects) return initialProjects;
      return JSON.parse(savedProjects).map((project) => {
        const { weatherLocation: _removedWeatherLocation, community, ...savedProject } = project;
        const communityName = community || project.name;
        return {
          country: "新加坡", city: "新加坡", district: communityName || "", address: "",
          timezone: "Asia/Singapore (UTC+8)",
          ...initialProjects.find((item) => item.id === project.id), ...savedProject,
          name: communityName,
        };
      });
    } catch {
      return initialProjects;
    }
  });
  const [operationLogs, setOperationLogs] = useState(() => {
    try {
      const savedLogs = window.localStorage.getItem("u2g-platform-operation-logs-v1");
      return savedLogs ? JSON.parse(savedLogs) : initialPlatformAuditLogs;
    } catch {
      return initialPlatformAuditLogs;
    }
  });
  const [reminderPolicies, setReminderPolicies] = useState(initialReminderPolicies);
  const [tabletDevices, setTabletDevices] = useState(() => {
    try {
      const savedDevices = window.localStorage.getItem("u2g-tablet-devices");
      if (!savedDevices) return initialTabletDevices;
      return JSON.parse(savedDevices).map((device) => {
        const preset = initialTabletDevices.find((item) => item.id === device.id);
        const { status: legacyStatus, ...savedDevice } = device;
        const onlineStatus = ["在线", "离线"].includes(device.onlineStatus)
          ? device.onlineStatus
          : ["在线", "离线"].includes(legacyStatus)
            ? legacyStatus
            : preset?.onlineStatus || (/刚刚|分钟/.test(device.lastOnline || "") ? "在线" : "离线");
        return {
          currentVersion: device.currentVersion ?? preset?.currentVersion ?? "",
          romVersion: device.romVersion ?? preset?.romVersion ?? "",
          apkVersion: device.apkVersion ?? preset?.apkVersion ?? "",
          networkType: device.networkType ?? preset?.networkType ?? "",
          ipAddress: device.ipAddress ?? preset?.ipAddress ?? "",
          sn: device.sn || preset?.sn || "SN 待补充",
          ...savedDevice,
          projectId: device.boundElderlyId ? (device.projectId || preset?.projectId || "") : "",
          usageRecords: Array.isArray(device.usageRecords) ? device.usageRecords : preset?.usageRecords || [],
          versionStatus: device.versionStatus ?? preset?.versionStatus ?? "待上报",
          bindingStatus: device.bindingStatus || (device.boundElderlyId ? "已绑定" : "待绑定"),
          onlineStatus,
          lastOnline: !device.boundElderlyId && device.lastOnline === "尚未激活" ? "尚未上线" : device.lastOnline || preset?.lastOnline || "尚未上线",
        };
      });
    } catch {
      return initialTabletDevices;
    }
  });
  const [familyRelations, setFamilyRelations] = useState(initialFamilyRelations);
  const [reminderRecords, setReminderRecords] = useState(() => {
    try {
      const savedReminders = window.localStorage.getItem("u2g-reminders-v12-final");
      if (!savedReminders) return initialReminders;
      const parsedReminders = JSON.parse(savedReminders);
      const savedIds = new Set(parsedReminders.map((reminder) => reminder.id));
      return [...parsedReminders, ...initialReminders.filter((reminder) => !savedIds.has(reminder.id))];
    } catch {
      return initialReminders;
    }
  });
  const reminderDeleteAttempts = useRef(new Set());
  const [emergencyHelpEvents, setEmergencyHelpEvents] = useState(() => {
    try {
      window.localStorage.removeItem("u2g-emergency-assistance-events-v2");
      window.localStorage.removeItem("u2g-emergency-assistance-events-v3");
      const savedEvents = window.localStorage.getItem("u2g-emergency-assistance-events-v4");
      return (savedEvents ? JSON.parse(savedEvents) : initialEmergencyHelpEvents).map(normalizeEmergencyAssistanceEvent);
    } catch {
      return initialEmergencyHelpEvents.map(normalizeEmergencyAssistanceEvent);
    }
  });
  const [leisureEntertainmentEntries, setLeisureEntertainmentEntries] = useState(readLeisureEntertainmentEntries);
  const [recommendationStrategies, setRecommendationStrategies] = useState(() => {
    try {
      const savedStrategies = window.localStorage.getItem("u2g-right-recommendations-v19-created-at-order");
      if (!savedStrategies) return dedupeSourceRecommendations(initialRecommendationStrategies);
      const mergedStrategies = JSON.parse(savedStrategies).map((item) => {
        const preset = initialRecommendationStrategies.find((record) => record.id === item.id);
        const merged = preset ? { ...preset, ...item, createdAt: item.createdAt || preset.createdAt, sourceId: item.sourceId || preset.sourceId, sourceName: item.sourceName || preset.sourceName, sourceUpdatedAt: item.sourceUpdatedAt || preset.sourceUpdatedAt } : { ...item, createdAt: item.createdAt || recommendationMockNow };
        if (merged.type !== "third_party_entertainment") return merged;
        const { sourceUnavailable: _sourceUnavailable, ...directEntertainment } = merged;
        return directEntertainment;
      });
      const savedIds = new Set(mergedStrategies.map((item) => item.id));
      return dedupeSourceRecommendations([...mergedStrategies, ...initialRecommendationStrategies.filter((item) => !savedIds.has(item.id))]);
    } catch {
      return dedupeSourceRecommendations(initialRecommendationStrategies);
    }
  });
  const [recommendationCalendarInsert, setRecommendationCalendarInsert] = useState(null);
  const [activityRecommendationSyncError, setActivityRecommendationSyncError] = useState("");
  const [activityRecommendationMinute, setActivityRecommendationMinute] = useState(communityActivityRecommendationNow);
  const [communityStaff, setCommunityStaff] = useState(initialCommunityStaff);
  const [communityMembers, setCommunityMembers] = useState(readCommunityMembers);
  const [roles, setRoles] = useState(readRoles);
  const [safetyNews, setSafetyNews] = useState(() => {
    try {
      const savedNews = window.localStorage.getItem("u2g-community-content-v22-topics-split");
      const records = savedNews ? JSON.parse(savedNews) : initialSafetyNews;
      return mergeSharedAnnouncements(records).map((record) => {
        const recommendationType = recommendationTypeByCommunityContent[record.type];
        const linked = findSourceRecommendation(recommendationStrategies, record.id, recommendationType);
        return {
          ...record,
          syncToRecommendation: typeof record.syncToRecommendation === "boolean" ? record.syncToRecommendation : Boolean(linked?.enabled),
          recommendationStartsAt: record.recommendationStartsAt || linked?.startsAt || normalizeRecommendationSourceDateTime(record.publishAt),
          recommendationEndsAt: record.recommendationEndsAt || linked?.endsAt || normalizeRecommendationSourceDateTime(record.validUntil, true),
        };
      });
    } catch {
      return mergeSharedAnnouncements(initialSafetyNews).map((record) => {
        const recommendationType = recommendationTypeByCommunityContent[record.type];
        const linked = findSourceRecommendation(recommendationStrategies, record.id, recommendationType);
        return { ...record, syncToRecommendation: Boolean(linked?.enabled), recommendationStartsAt: linked?.startsAt || normalizeRecommendationSourceDateTime(record.publishAt), recommendationEndsAt: linked?.endsAt || normalizeRecommendationSourceDateTime(record.validUntil, true) };
      });
    }
  });
  const [communityTopics, setCommunityTopics] = useState(() => {
    try {
      const savedTopics = window.localStorage.getItem("u2g-community-topics-v11");
      return (savedTopics ? JSON.parse(savedTopics) : initialCommunityTopics).map(normalizeCommunityTopic);
    } catch {
      return initialCommunityTopics;
    }
  });
  const [topicComments, setTopicComments] = useState(() => {
    try {
      const savedComments = window.localStorage.getItem("u2g-community-topic-comments-v12");
      return (savedComments ? JSON.parse(savedComments) : initialTopicComments).map(normalizeTopicComment);
    } catch {
      return initialTopicComments;
    }
  });
  const [communityTopicScenario, setCommunityTopicScenario] = useState("normal");
  const [serviceCategories, setServiceCategories] = useState(() => {
    try {
      const savedCategories = window.localStorage.getItem("u2g-service-categories-v11-directory");
      return savedCategories ? JSON.parse(savedCategories) : initialServiceCategories;
    } catch {
      return initialServiceCategories;
    }
  });
  const [serviceCategorySettings, setServiceCategorySettings] = useState(() => {
    try {
      const savedSettings = window.localStorage.getItem("u2g-service-category-settings-v1");
      return savedSettings ? JSON.parse(savedSettings) : unifiedServiceCategorySettings;
    } catch {
      return unifiedServiceCategorySettings;
    }
  });
  const [serviceBookings, setServiceBookings] = useState(() => (serviceDemoMode ? ensureSharedServiceAssistanceDemoBaseline() : readSharedServiceAssistanceRecords()).map((record) => normalizeServiceAssistanceRecord(record)));
  const [serviceCatalog, setServiceCatalog] = useState(() => {
    try {
      const savedServices = window.localStorage.getItem("u2g-service-catalog-v8-service-items")
        || window.localStorage.getItem("u2g-service-catalog-v7-community-ids");
      return savedServices ? migrateServiceCatalogCollection(JSON.parse(savedServices)) : initialServiceCatalog;
    } catch {
      return initialServiceCatalog;
    }
  });
  const [communityActivities, setCommunityActivities] = useState(() => {
    try {
      const savedActivities = window.localStorage.getItem("u2g-community-activities-v26-derived-status");
      const records = savedActivities ? JSON.parse(savedActivities) : initialCommunityActivities;
      return records.map(normalizeCommunityActivityScope);
    } catch {
      return initialCommunityActivities.map(normalizeCommunityActivityScope);
    }
  });
  const [serviceConversations, setServiceConversations] = useState(serviceCommunicationFixture);
  const [serviceCommunicationTargetId, setServiceCommunicationTargetId] = useState("");
  const [customActivityScopes, setCustomActivityScopes] = useState(() => {
    try {
      const savedScopes = window.localStorage.getItem(activityScopeStorageKey);
      return savedScopes ? JSON.parse(savedScopes) : [];
    } catch {
      return [];
    }
  });
  const [familyAlbumBatches] = useState(() => {
    try {
      const savedBatches = window.localStorage.getItem("u2g-family-album-batches-v12");
      return savedBatches ? JSON.parse(savedBatches) : initialFamilyAlbumBatches;
    } catch {
      return initialFamilyAlbumBatches;
    }
  });
  const [sensorDevices, setSensorDevices] = useState(() => {
    try {
      const savedDevices = window.localStorage.getItem("u2g-sensor-devices");
      return savedDevices ? JSON.parse(savedDevices) : initialSensorDevices;
    } catch {
      return initialSensorDevices;
    }
  });
  const [inactivityRules, setInactivityRules] = useState(() => {
    try {
      const savedRules = window.localStorage.getItem("u2g-inactivity-rules");
      return savedRules ? { ...initialInactivityRules, ...JSON.parse(savedRules) } : initialInactivityRules;
    } catch {
      return initialInactivityRules;
    }
  });
  const [communityInactivityRules, setCommunityInactivityRules] = useState(() => {
    try {
      const savedCommunityRules = window.localStorage.getItem("u2g-community-inactivity-rules");
      if (savedCommunityRules) return JSON.parse(savedCommunityRules);
      const savedRule = window.localStorage.getItem("u2g-global-inactivity-rule");
      const legacyRule = savedRule ? { ...initialGlobalInactivityRule, ...JSON.parse(savedRule) } : initialGlobalInactivityRule;
      return Object.fromEntries(["PRJ-001", "PRJ-002", "PRJ-003", "PRJ-004"].map((projectId) => [projectId, { ...legacyRule }]));
    } catch {
      return Object.fromEntries(["PRJ-001", "PRJ-002", "PRJ-003", "PRJ-004"].map((projectId) => [projectId, { ...initialGlobalInactivityRule }]));
    }
  });
  const [communityOfflineRules, setCommunityOfflineRules] = useState(() => {
    try {
      const savedRules = window.localStorage.getItem("u2g-community-offline-rules-v1");
      return savedRules ? JSON.parse(savedRules) : {};
    } catch {
      return {};
    }
  });
  const [deviceOfflineEvents, setDeviceOfflineEvents] = useState(() => {
    try {
      const savedEvents = window.localStorage.getItem("u2g-device-offline-events-v1");
      return savedEvents ? JSON.parse(savedEvents) : [];
    } catch {
      return [];
    }
  });
  const [weatherLocations, setWeatherLocations] = useState(() => {
    try {
      const savedLocations = window.localStorage.getItem("u2g-weather-locations-v11");
      return savedLocations ? JSON.parse(savedLocations) : initialWeatherLocations;
    } catch {
      return initialWeatherLocations;
    }
  });
  const [weatherQueries] = useState(initialWeatherQueries);
  const [weatherAudits, setWeatherAudits] = useState(() => {
    try {
      const savedAudits = window.localStorage.getItem("u2g-weather-location-audits-v11");
      return savedAudits ? JSON.parse(savedAudits) : initialWeatherLocationAudits;
    } catch {
      return initialWeatherLocationAudits;
    }
  });
  const [careScripts, setCareScripts] = useState(() => {
    try {
      const savedScripts = window.localStorage.getItem("u2g-care-scripts-v1");
      const records = savedScripts ? JSON.parse(savedScripts) : initialCareScripts;
      return careScriptMockApi.hydrate(records);
    } catch {
      return initialCareScripts;
    }
  });
  const [drawer, setDrawer] = useState(null);
  const [deviceDrawer, setDeviceDrawer] = useState(null);
  const [tabletTarget, setTabletTarget] = useState(null);
  const [elderlyDetailId, setElderlyDetailId] = useState(null);
  const [elderlyDetailInitialTab, setElderlyDetailInitialTab] = useState("profile");
  const [relativeDetailId, setRelativeDetailId] = useState(null);
  const [spaceTarget, setSpaceTarget] = useState(null);
  const [globalRuleOpen, setGlobalRuleOpen] = useState(false);
  const [overviewContext, setOverviewContext] = useState("");
  const [overviewToast, setOverviewToast] = useState("");
  const [communityTopicToast, setCommunityTopicToast] = useState("");
  const [currentProjectId, setCurrentProjectId] = useState("PRJ-001");
  const [policyProjectId, setPolicyProjectId] = useState("PRJ-001");
  const [pendingProjectId, setPendingProjectId] = useState("");
  const currentMenuGroups = platformMode === "platform" ? platformMenuGroups : communityMenuGroups;
  const currentProject = projects.find((project) => project.id === currentProjectId) || projects.find((project) => project.status === "启用") || projects[0];
  const currentInactivityRule = communityInactivityRules[currentProjectId] || initialGlobalInactivityRule;
  const policyProject = projects.find((project) => project.id === policyProjectId) || projects[0];
  const policyInactivityRule = communityInactivityRules[policyProject?.id] || initialGlobalInactivityRule;
  const policyOfflineRule = { ...DEFAULT_OFFLINE_POLICY, ...(communityOfflineRules[policyProject?.id] || {}) };
  const policyAppliedDeviceCount = useMemo(() => {
    const projectId = policyProject?.id;
    if (!projectId) return 0;
    const validSensors = sensorDevices.filter((device) => {
      const elderly = elderlyRecords.find((record) => record.id === device.elderlyId);
      const elderlyProjectId = elderly?.projectId || projects.find((project) => [elderly?.project, elderly?.community].includes(project.name))?.id || "";
      return elderlyProjectId === projectId && device.installStatus === "已安装" && Boolean(device.elderlyId);
    });
    const ids = new Set();
    if (policyInactivityRule.enabled) validSensors.forEach((device) => ids.add(device.id));
    if (policyOfflineRule.enabled && !validateOfflinePolicy(policyOfflineRule)) {
      validSensors.forEach((device) => ids.add(device.id));
      tabletDevices.filter((device) => device.projectId === projectId && device.bindingStatus === "已绑定" && Boolean(device.boundElderlyId) && device.status !== "已停用").forEach((device) => ids.add(device.id));
    }
    return ids.size;
  }, [elderlyRecords, policyInactivityRule, policyOfflineRule, policyProject?.id, sensorDevices, tabletDevices]);
  const currentCommunityMember = communityMembers.find((member) => member.projectId === currentProject?.id && member.name === "赵亚男" && member.status === "已启用")
    || communityMembers.find((member) => member.projectId === currentProject?.id && member.status === "已启用");
  const currentCommunityRole = roles.find((role) => role.id === currentCommunityMember?.roleId);
  const hasCommunityPermission = (moduleId, action) => Boolean(currentCommunityRole?.isAdmin || currentCommunityRole?.permissionMatrix?.[moduleId]?.includes(action));
  const currentPlatformMember = communityMembers.find((member) => !member.projectId && member.name === "赵亚男" && member.status === "已启用")
    || communityMembers.find((member) => !member.projectId && member.status === "已启用");
  const currentPlatformRole = roles.find((role) => role.id === currentPlatformMember?.roleId);
  const permissionModuleId = (moduleId) => ({ tabletDevices: "devices", platformTabletDevices: "tabletOta", communityTopics: "lifeInformation" })[moduleId] || moduleId;
  const canViewMenuItem = (moduleId) => platformMode === "platform"
    ? Boolean(currentPlatformRole?.isAdmin || (moduleId !== "familyAppUpdates" && currentPlatformRole?.permissionMatrix?.[permissionModuleId(moduleId)]?.includes("view")))
    : hasCommunityPermission(permissionModuleId(moduleId), "view");
  const visibleMenuGroups = currentMenuGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => canViewMenuItem(item.key)) }))
    .filter((group) => group.items.length);
  const currentMenuKeys = useMemo(() => new Set(visibleMenuGroups.flatMap((group) => group.items.map((item) => item.key))), [visibleMenuGroups]);
  const fallbackActive = visibleMenuGroups[0]?.items[0]?.key || (platformMode === "platform" ? "platformOverview" : "overview");
  const safeActive = currentMenuKeys.has(active) ? active : fallbackActive;
  const overviewQuickPermissions = {
    elderly: hasCommunityPermission("elderly", "create"),
    reminder: hasCommunityPermission("elderly", "edit"),
    announcement: hasCommunityPermission("communityAnnouncements", "create"),
    activity: hasCommunityPermission("activities", "create"),
  };
  const authorizedProjects = projects.filter((project) => project.status === "启用");
  const scopedElderlyRecords = useMemo(() => elderlyRecords.filter((record) => record.community === currentProject?.name), [elderlyRecords, currentProject?.name]);
  const scopedElderlyIds = useMemo(() => new Set(scopedElderlyRecords.map((record) => record.id)), [scopedElderlyRecords]);
  const scopedRelativeAccounts = useMemo(() => relativeAccounts.filter((account) => account.links.some((link) => scopedElderlyIds.has(link.elderlyId))), [scopedElderlyIds]);
  const scopedTabletDevices = useMemo(() => tabletDevices.filter((device) => device.projectId ? device.projectId === currentProject?.id : scopedElderlyIds.has(device.boundElderlyId)), [tabletDevices, currentProject?.id, scopedElderlyIds]);
  const scopedSensorDevices = useMemo(() => sensorDevices.filter((device) => scopedElderlyIds.has(device.elderlyId)), [sensorDevices, scopedElderlyIds]);
  const scopedReminderRecords = useMemo(() => reminderRecords.filter((record) => scopedElderlyIds.has(record.elderlyId)), [reminderRecords, scopedElderlyIds]);
  const scopedEmergencyEvents = useMemo(() => emergencyHelpEvents.filter((event) => scopedElderlyIds.has(event.elderlyId)), [emergencyHelpEvents, scopedElderlyIds]);
  const serviceCommunicationUnread = useMemo(() => serviceConversations.filter((conversation) => conversation.projectId === currentProject?.id).reduce((total, conversation) => total + Number(conversation.staffUnreadReplyCount || 0), 0), [serviceConversations, currentProject?.id]);
  const scopedAlbumBatches = useMemo(() => familyAlbumBatches.filter((batch) => scopedElderlyIds.has(batch.elderlyId)), [familyAlbumBatches, scopedElderlyIds]);
  const scopedCommunityActivities = useMemo(() => communityActivities.filter((activity) => activity.projectId === currentProject?.id), [communityActivities, currentProject?.id]);
  const scopedActivityCategories = useMemo(() => {
    const scopes = [
      ...defaultActivityScopes.map((scope) => ({ ...scope, projectId: currentProject?.id })),
      ...customActivityScopes.filter((scope) => scope.projectId === currentProject?.id),
    ];
    scopedCommunityActivities.forEach((activity) => {
      if (!activity.activityScopeId || scopes.some((scope) => scope.id === activity.activityScopeId || scope.name === activity.activityScopeName)) return;
      scopes.push({ id: activity.activityScopeId, name: activity.activityScopeName, projectId: currentProject?.id, legacy: true });
    });
    return scopes;
  }, [customActivityScopes, currentProject?.id, scopedCommunityActivities]);
  const scopedActivityIds = useMemo(() => new Set(scopedCommunityActivities.map((activity) => activity.id)), [scopedCommunityActivities]);
  const scopedRegistrations = useMemo(() => initialActivityRegistrations.filter((registration) => scopedActivityIds.has(registration.activityId) && scopedElderlyIds.has(registration.elderlyId)), [scopedActivityIds, scopedElderlyIds]);
  const scopedSafetyNews = useMemo(() => safetyNews.filter((record) => record.projectId === currentProject?.id), [safetyNews, currentProject?.id]);
  const scopedCommunityStaff = useMemo(() => communityStaff.filter((record) => record.projectId === currentProject?.id), [communityStaff, currentProject?.id]);
  const scopedCommunityTopics = useMemo(() => communityTopics.filter((record) => record.projectId === currentProject?.id), [communityTopics, currentProject?.id]);
  const scopedTopicComments = useMemo(() => topicComments.filter((record) => record.projectId === currentProject?.id), [topicComments, currentProject?.id]);
  const scopedServiceCategories = useMemo(() => serviceCategories.filter((category) => category.projectId === currentProject?.id), [serviceCategories, currentProject?.id]);
  const scopedServiceBookings = useMemo(() => serviceBookings.filter((booking) => booking.projectId === currentProject?.id), [serviceBookings, currentProject?.id]);
  const serviceReviewSummaries = useMemo(() => Object.fromEntries(serviceCatalog.map((service) => [service.id, getServiceReviewSummary([service.id, ...(service.legacyServiceIds || [])])])), [serviceBookings, serviceCatalog]);
  const scopedRecommendationStrategies = useMemo(() => recommendationStrategies
    .filter((record) => record.type === "activity"
      ? record.activityRecommendationConfigured && record.projectId === currentProject?.id
      : (record.projectId || "PRJ-001") === currentProject?.id)
    .map((record) => {
      if (record.type === "activity") {
        const activityId = record.activityId || record.sourceId;
        const activity = scopedCommunityActivities.find(item => item.id === activityId);
        const { publishAt, endAt } = communityActivitySourceBounds(activity);
        return { ...record, activityId, sourceName: activity?.title || record.sourceName,
          activityPublishedAt: publishAt, activityEndsAt: endAt,
          enabled: Boolean(record.activityRecommendationConfigured && record.enabled),
          sourceSyncEnabled: Boolean(record.activityRecommendationConfigured && record.enabled),
          sourceStatus: !activity ? "未找到来源活动" : activity.isOffline ? "已下架" : endAt && endAt <= activityRecommendationMinute ? "已结束" : publishAt && publishAt <= activityRecommendationMinute ? "已发布" : "未发布",
          sourceUnavailable: !isCommunityActivityRecommendationSource(activity, record.projectId, activityRecommendationMinute),
        };
      }
      if (record.type === "third_party_entertainment") {
        const entry = leisureEntertainmentEntries.find((item) => item.id === record.sourceId);
        return { ...record, name: entry?.name || record.name, sourceName: entry?.name || record.sourceName, thirdPartyUrl: entry?.entryUrl || record.thirdPartyUrl, sourceUnavailable: !entry?.enabled };
      }
      const source = scopedSafetyNews.find((item) => item.id === record.sourceId);
      if (!source) return record;
      const sourceStatus = getCommunityContentStatus(source);
      return { ...record, sourceSyncEnabled: Boolean(source.syncToRecommendation), sourceStatus, sourceUnavailable: !isCommunityContentAvailable(source) };
    }), [recommendationStrategies, currentProject?.id, leisureEntertainmentEntries, scopedSafetyNews, scopedCommunityActivities, activityRecommendationMinute]);
  const activeLabel = useMemo(() => allMenuGroups.flatMap((group) => group.items).find((item) => item.key === safeActive)?.label, [safeActive]);
  const elderlyDetailRecord = (platformMode === "platform" ? elderlyRecords : scopedElderlyRecords).find((record) => record.id === elderlyDetailId);
  const relativeDetailRecord = (platformMode === "platform" ? relativeAccounts : scopedRelativeAccounts).find((account) => account.id === relativeDetailId);
  const communityActivityRecords = useMemo(() => scopedCommunityActivities.map((activity) => ({ ...activity, status: getCommunityActivityStatus(activity), registrationPhase: getCommunityActivityRegistrationPhase(activity), interestCount: new Set(scopedRegistrations.filter((registration) => registration.activityId === activity.id).map((registration) => registration.elderlyId)).size })), [scopedCommunityActivities, scopedRegistrations]);
  const hasOpenEditor = Boolean(drawer || deviceDrawer || tabletTarget || spaceTarget || globalRuleOpen || elderlyDetailRecord || relativeDetailRecord || pendingNavigation);
  useEffect(() => {
    if (active !== safeActive) setActive(safeActive);
  }, [active, safeActive]);
  const closeOpenEditors = () => {
    setDrawer(null); setDeviceDrawer(null); setTabletTarget(null); setSpaceTarget(null); setGlobalRuleOpen(false);
    setElderlyDetailId(null); setElderlyDetailInitialTab("profile"); setRelativeDetailId(null); setOverviewContext("");
  };

  const applyPlatformMode = (nextMode) => {
    closeOpenEditors();
    setPlatformMode(nextMode);
    setActive(nextMode === "platform" ? "platformOverview" : "overview");
  };

  const switchPlatformMode = (nextMode) => {
    if (nextMode === platformMode) return;
    if (active === "leisureEntertainment" && leisureEntertainmentDirty) {
      setPendingNavigation({ type: "mode", value: nextMode });
      return;
    }
    applyPlatformMode(nextMode);
  };

  const applyModuleNavigation = (moduleId) => {
    setActive(["sensorDevices", "activity"].includes(moduleId) ? "tabletDevices" : moduleId);
    setOverviewContext("");
    if (moduleId !== "elderly") setElderlyDetailId(null);
    if (moduleId !== "relations") setRelativeDetailId(null);
  };

  const requestModuleNavigation = (moduleId) => {
    if (moduleId === active) return;
    if (active === "leisureEntertainment" && leisureEntertainmentDirty) {
      setPendingNavigation({ type: "module", value: moduleId });
      return;
    }
    applyModuleNavigation(moduleId);
  };

  const applyCommunitySwitch = (projectId) => {
    setCurrentProjectId(projectId);
    closeOpenEditors();
    setActive(active === "elderlyDataDashboard" ? active : "overview");
    setPendingProjectId("");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const requestCommunitySwitch = (projectId) => {
    if (projectId === currentProjectId) return;
    if (hasOpenEditor) setPendingProjectId(projectId);
    else applyCommunitySwitch(projectId);
  };

  const enterCommunity = (projectId) => {
    setPlatformMode("community");
    applyCommunitySwitch(projectId);
  };
  const openCommunityModule = (projectId, moduleId) => {
    setPlatformMode("community");
    setCurrentProjectId(projectId);
    closeOpenEditors();
    setActive(moduleId);
    setPendingProjectId("");
    setOverviewContext("");
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  const resetAcceptance = () => {
    setPlatformMode("community"); setCurrentProjectId("PRJ-001"); setOverviewScenario(acceptanceMode ? "demo" : "normal"); setPlatformOverviewScenario(acceptanceMode ? "complete" : "normal"); setRecommendationScenario("normal"); setServiceRecordScenario("normal"); setElderlyScenario("normal"); setCommunityActivityScenario("normal"); setCommunityContentScenario("normal"); setCommunityTopicScenario("normal"); setTabletDetailScenario("normal"); setLeisureEntertainmentScenario("normal"); setLeisureEntertainmentDirty(false); setPendingNavigation(null); setActive("overview"); setDrawer(null); setDeviceDrawer(null); setTabletTarget(null);
    setElderlyDetailId(null); setRelativeDetailId(null); setSpaceTarget(null); setGlobalRuleOpen(false); setOverviewContext(""); setOverviewToast("");
    setCareScripts(initialCareScripts);
    setReminderPolicies(initialReminderPolicies);
    setTabletDevices(initialTabletDevices);
    setCommunityInactivityRules(Object.fromEntries(["PRJ-001", "PRJ-002", "PRJ-003", "PRJ-004"].map((projectId) => [projectId, { ...initialGlobalInactivityRule }])));
    setEmergencyHelpEvents(initialEmergencyHelpEvents.map(normalizeEmergencyAssistanceEvent));
    window.localStorage.removeItem(tabletOtaStorageKey);
    window.localStorage.removeItem("u2g-emergency-assistance-events-v2");
    window.localStorage.removeItem("u2g-emergency-assistance-events-v3");
    window.localStorage.removeItem("u2g-emergency-assistance-events-v4");
    setAcceptanceResetSignal((value) => value + 1);
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  const applyAcceptanceNavigation = (moduleId) => {
    if (["sensorDevices", "activity"].includes(moduleId)) moduleId = "tabletDevices";
    if (!availableMenuKeys.has(moduleId)) return;
    setPlatformMode(platformMenuKeys.has(moduleId) ? "platform" : "community"); setActive(moduleId); setDrawer(null); setDeviceDrawer(null); setTabletTarget(null); setSpaceTarget(null); setGlobalRuleOpen(false); setOverviewContext("");
    if (moduleId !== "elderly") setElderlyDetailId(null);
    if (moduleId !== "relations") setRelativeDetailId(null);
    if (moduleId !== "overview") setOverviewScenario("normal");
    setAcceptanceResetSignal((value) => value + 1);
  };
  const navigateFromAcceptance = (moduleId) => {
    if (!availableMenuKeys.has(moduleId)) return;
    if (moduleId !== active && active === "leisureEntertainment" && leisureEntertainmentDirty) {
      setPendingNavigation({ type: "acceptance", value: moduleId });
      return;
    }
    applyAcceptanceNavigation(moduleId);
  };
  const confirmPendingNavigation = () => {
    const next = pendingNavigation;
    setPendingNavigation(null);
    setLeisureEntertainmentDirty(false);
    if (!next) return;
    if (next.type === "mode") applyPlatformMode(next.value);
    else if (next.type === "acceptance") applyAcceptanceNavigation(next.value);
    else applyModuleNavigation(next.value);
  };

  const navigateFromOverview = ({ page, filter = "", drawer: nextDrawer, elderlyName = "", detailTab = "profile", conversationId = "", activityId = "" } = {}) => {
    if (!page) return;
    if (["sensorDevices", "activity"].includes(page)) {
      setActive("tabletDevices");
      setOverviewContext("");
      setDeviceDrawer(null);
      return;
    }
    setActive(page);
    setOverviewContext(filter);
    if (page === "serviceCommunication") setServiceCommunicationTargetId(conversationId);
    if (page === "activities" && activityId) {
      const activity = communityActivityRecords.find((record) => record.id === activityId);
      if (activity) setDrawer({ kind: "activity", mode: "view", record: activity });
    }
    if (page === "elderly") {
      setElderlyDetailInitialTab(detailTab);
      setElderlyDetailId(elderlyName ? scopedElderlyRecords.find((record) => record.name === elderlyName)?.id || null : null);
    }
    if (page === "relations") setRelativeDetailId(null);
    if (!nextDrawer) return;
    if (nextDrawer.kind === "sensorCreate") setDeviceDrawer(nextDrawer);
    else setDrawer(nextDrawer);
  };

  const openOverviewQuickAction = (action) => {
    setOverviewToast("");
    if (action === "elderly") setDrawer({ kind: "elderly", mode: "create", source: "overview" });
    if (action === "reminder") setDrawer({ kind: "overviewReminderPicker", source: "overview" });
    if (action === "announcement") setDrawer({ kind: "safety", mode: "edit", contentType: "社区公告", source: "overview" });
    if (action === "activity") setDrawer({ kind: "activity", mode: "edit", source: "overview" });
  };

  const completeOverviewQuickAction = (message) => {
    if (drawer?.source !== "overview") return;
    setActive("overview");
    setOverviewContext("");
    setOverviewToast(message);
  };

  useEffect(() => {
    window.localStorage.setItem("u2g-elderly-records", JSON.stringify(elderlyRecords));
  }, [elderlyRecords]);

  useEffect(() => {
    window.localStorage.setItem("u2g-projects", JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    window.localStorage.setItem("u2g-platform-operation-logs-v1", JSON.stringify(operationLogs));
  }, [operationLogs]);

  useEffect(() => {
    window.localStorage.setItem("u2g-tablet-devices", JSON.stringify(tabletDevices));
  }, [tabletDevices]);

  useEffect(() => {
    window.localStorage.setItem("u2g-reminders-v12-final", JSON.stringify(reminderRecords));
  }, [reminderRecords]);

  useEffect(() => {
    window.localStorage.setItem("u2g-emergency-assistance-events-v4", JSON.stringify(emergencyHelpEvents));
  }, [emergencyHelpEvents]);

  useEffect(() => {
    window.localStorage.setItem(leisureEntertainmentStorageKey, JSON.stringify(leisureEntertainmentEntries));
  }, [leisureEntertainmentEntries]);

  useEffect(() => {
    window.localStorage.setItem(communityMembersStorageKey, JSON.stringify(communityMembers));
  }, [communityMembers]);

  useEffect(() => {
    const normalizedRoles = normalizeRoleRecords(roles);
    if (JSON.stringify(normalizedRoles) !== JSON.stringify(roles)) {
      setRoles(normalizedRoles);
      return;
    }
    window.localStorage.setItem(roleStorageKey, JSON.stringify(normalizedRoles));
  }, [roles]);

  useEffect(() => {
    window.localStorage.setItem("u2g-right-recommendations-v19-created-at-order", JSON.stringify(recommendationStrategies));
  }, [recommendationStrategies]);
  useEffect(() => {
    const timer = window.setInterval(() => setActivityRecommendationMinute(communityActivityRecommendationNow()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const publish = () => {
      try {
        const overrides = JSON.parse(window.localStorage.getItem(recommendationScheduleOverrideStorageKey) || "{}");
        publishSharedCommunityActivityRecommendations(recommendationStrategies, communityActivities, overrides);
        setActivityRecommendationSyncError("");
      } catch {
        setActivityRecommendationSyncError("活动推荐未能同步到中控屏预览，请检查浏览器存储后重试。");
      }
    };
    publish();
    window.addEventListener("u2g:recommendation-schedule-updated", publish);
    return () => window.removeEventListener("u2g:recommendation-schedule-updated", publish);
  }, [recommendationStrategies, communityActivities]);


  useEffect(() => {
    window.localStorage.setItem("u2g-community-content-v22-topics-split", JSON.stringify(safetyNews));
  }, [safetyNews]);

  useEffect(() => subscribeSharedCommunityAnnouncements((sharedRecords) => {
    setSafetyNews((items) => mergeSharedAnnouncements(items, sharedRecords));
  }), []);

  useEffect(() => {
    window.localStorage.setItem("u2g-community-topics-v11", JSON.stringify(communityTopics));
  }, [communityTopics]);

  useEffect(() => {
    window.localStorage.setItem("u2g-community-topic-comments-v12", JSON.stringify(topicComments));
  }, [topicComments]);

  useEffect(() => {
    window.localStorage.setItem("u2g-community-activities-v26-derived-status", JSON.stringify(communityActivities));
  }, [communityActivities]);

  useEffect(() => {
    window.localStorage.setItem(activityScopeStorageKey, JSON.stringify(customActivityScopes));
  }, [customActivityScopes]);

  useEffect(() => {
    window.localStorage.setItem("u2g-service-categories-v11-directory", JSON.stringify(serviceCategories));
  }, [serviceCategories]);

  useEffect(() => {
    window.localStorage.setItem("u2g-service-category-settings-v1", JSON.stringify(serviceCategorySettings));
  }, [serviceCategorySettings]);

  useEffect(() => {
    const syncSharedRecords = () => {
      const next = readSharedServiceAssistanceRecords().map((record) => normalizeServiceAssistanceRecord(record));
      setServiceBookings((current) => JSON.stringify(next) === JSON.stringify(current) ? current : next);
    };
    syncSharedRecords();
    const unsubscribe = subscribeSharedServiceAssistanceRecords(syncSharedRecords);
    const timer = window.setInterval(syncSharedRecords, 1200);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem("u2g-service-catalog-v8-service-items", JSON.stringify(serviceCatalog));
  }, [serviceCatalog]);

  useEffect(() => {
    writeUnifiedServiceDirectoryRuntime({
      version: "2026-11-13",
      categorySettings: serviceCategorySettings,
      categories: serviceCategories,
      services: serviceCatalog,
    });
  }, [serviceCategorySettings, serviceCategories, serviceCatalog]);

  useEffect(() => {
    window.localStorage.setItem("u2g-family-album-batches-v12", JSON.stringify(familyAlbumBatches));
  }, [familyAlbumBatches]);

  useEffect(() => {
    window.localStorage.setItem("u2g-sensor-devices", JSON.stringify(sensorDevices));
  }, [sensorDevices]);

  useEffect(() => {
    window.localStorage.setItem("u2g-inactivity-rules", JSON.stringify(inactivityRules));
  }, [inactivityRules]);

  useEffect(() => {
    window.localStorage.setItem("u2g-community-inactivity-rules", JSON.stringify(communityInactivityRules));
  }, [communityInactivityRules]);

  useEffect(() => {
    window.localStorage.setItem("u2g-community-offline-rules-v1", JSON.stringify(communityOfflineRules));
  }, [communityOfflineRules]);

  useEffect(() => {
    const now = new Date().toISOString();
    const normalizedDevices = [
      ...tabletDevices.map((device) => ({ ...device, installed: true, bound: device.bindingStatus === "已绑定" && Boolean(device.boundElderlyId), disabled: device.status === "已停用", lastReportAt: device.lastReportAt || "" })),
      ...sensorDevices.map((device) => ({ ...device, projectId: elderlyRecords.find((record) => record.id === device.elderlyId)?.projectId || "", installed: device.installStatus === "已安装", bound: Boolean(device.elderlyId), disabled: device.installStatus === "已停用", lastReportAt: device.lastReportAt || "" })),
    ];
    setDeviceOfflineEvents((current) => {
      const next = projects.reduce((events, project) => reconcileDeviceOfflineEvents({ events, devices: normalizedDevices, policy: { ...DEFAULT_OFFLINE_POLICY, ...(communityOfflineRules[project.id] || {}) }, projectId: project.id, now }), current);
      return JSON.stringify(next) === JSON.stringify(current) ? current : next;
    });
  }, [communityOfflineRules, elderlyRecords, projects, sensorDevices, tabletDevices]);

  useEffect(() => {
    window.localStorage.setItem("u2g-device-offline-events-v1", JSON.stringify(deviceOfflineEvents));
  }, [deviceOfflineEvents]);

  useEffect(() => {
    window.localStorage.setItem("u2g-weather-locations-v11", JSON.stringify(weatherLocations));
  }, [weatherLocations]);

  useEffect(() => {
    window.localStorage.setItem("u2g-weather-location-audits-v11", JSON.stringify(weatherAudits));
  }, [weatherAudits]);

  useEffect(() => {
    window.localStorage.setItem("u2g-care-scripts-v1", JSON.stringify(careScripts));
  }, [careScripts]);

  const saveElderlyRecord = (nextRecord) => {
    const created = !nextRecord.id;
    if (nextRecord.id) {
      const previousRecord = elderlyRecords.find((record) => record.id === nextRecord.id);
      if (!previousRecord || (platformMode === "platform" && previousRecord.projectId !== nextRecord.projectId)) return;
      if (previousRecord && previousRecord.address !== nextRecord.address) {
        const now = "2026-07-27 10:30";
        const currentLocation = weatherMockApi.getLocation(weatherLocations, "老人", nextRecord.id);
        const pendingLocation = {
          ...(currentLocation || {}),
          id: currentLocation?.id || `LOC-E-${nextRecord.id.split("-").pop()}`,
          ownerType: "老人",
          ownerId: nextRecord.id,
          status: "待完善",
          countryCode: "",
          countryName: "",
          regionCode: "",
          regionName: "",
          cityCode: "",
          cityName: "",
          latitude: null,
          longitude: null,
          timezone: "",
          source: "老人档案地址解析",
          sourceDetail: nextRecord.address || "待补充",
          updatedAt: now,
          syncStatus: "待同步",
          syncedAt: "",
          invalidReason: nextRecord.address && nextRecord.address !== "待补充" ? "居住地址已变更，等待地址解析并确认唯一城市" : "居住地址缺失，无法解析天气位置",
        };
        setWeatherLocations((records) => currentLocation ? records.map((item) => item.id === currentLocation.id ? pendingLocation : item) : [pendingLocation, ...records]);
        setWeatherAudits((items) => [{ id: `WA-${String(items.length + 1).padStart(3, "0")}`, ownerType: "老人", ownerId: nextRecord.id, action: "居住地址变更", before: previousRecord.address, after: nextRecord.address || "待补充", source: "老人档案", operator: "赵亚男", operatedAt: now, result: "等待重新解析" }, ...items]);
      }
      setElderlyRecords((records) => records.map((record) => record.id === nextRecord.id ? { ...nextRecord, updatedAt: "2026-07-16 17:20" } : record));
    } else {
      const nextNumber = Math.max(...elderlyRecords.map((record) => Number(record.id.split("-").pop()))) + 1;
      setElderlyRecords((records) => [{
        ...nextRecord,
        id: `SG-E-${String(nextNumber).padStart(6, "0")}`,
        family: 0,
        device: "待安装",
        updatedAt: "2026-07-16 17:20",
      }, ...records]);
    }
    if (created) completeOverviewQuickAction("老人档案已新增，运营概览已刷新");
    setDrawer(null);
  };

  const saveRelativeWeatherLocation = (account, selection) => {
    const result = weatherMockApi.saveRelativeLocation(weatherLocations, weatherAudits, account.id, selection);
    setWeatherLocations(result.records);
    setWeatherAudits(result.audits);
    setDrawer(null);
  };

  const saveCareScript = async (condition, input, record) => {
    try {
      const persistedRecords = JSON.parse(window.localStorage.getItem("u2g-care-scripts-v1") || "null");
      const currentRecords = careScriptMockApi.hydrate(Array.isArray(persistedRecords) ? persistedRecords : careScripts);
      if (!record && careScriptMockApi.getByCondition(currentRecords, condition.code)) {
        return { ok: false, message: `${condition.name}已配置话术，请在列表中编辑现有话术` };
      }
      if (record && !careScriptMockApi.getByCondition(currentRecords, condition.code)) {
        return { ok: false, message: "未找到可编辑的话术，请刷新后重试" };
      }
      const nextRecords = careScriptMockApi.save(currentRecords, condition, input);
      window.localStorage.setItem("u2g-care-scripts-v1", JSON.stringify(nextRecords));
      setCareScripts(nextRecords);
      return { ok: true };
    } catch {
      return { ok: false, message: "保存失败，已保留当前填写内容，请重试" };
    }
  };

  const toggleCareScript = (weatherCode) => {
    const operatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    setCareScripts((records) => records.map((item) => item.weatherCode === weatherCode && !item.builtIn
      ? { ...item, status: item.status === "启用" ? "停用" : "启用", updatedAt: operatedAt, operator: "赵亚男" }
      : item));
  };

  const saveReminder = (reminder) => {
    const operatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    if (reminder.id) {
      setReminderRecords((records) => records.map((item) => item.id === reminder.id ? {
        ...item,
        ...reminder,
        occurrences: item.occurrences || [],
        updatedBy: "赵亚男",
        updatedAt: operatedAt,
      } : item));
      setDrawer(null);
      return;
    }
    const nextNumber = Math.max(0, ...reminderRecords.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
    setReminderRecords((records) => [{
      ...reminder,
      id: `REM-${String(nextNumber).padStart(6, "0")}`,
      createdBy: "赵亚男",
      createdAt: operatedAt,
      updatedBy: "赵亚男",
      updatedAt: operatedAt,
      occurrences: [{ id: `OCC-${String(nextNumber).padStart(6, "0")}-01`, date: reminder.date, time: reminder.time, status: "未到时间", resultAt: "—" }],
    }, ...records]);
    completeOverviewQuickAction("老人提醒已配置，运营概览已刷新");
    setDrawer(null);
  };

  const deleteReminder = (id) => {
    const target = reminderRecords.find((reminder) => reminder.id === id);
    if (target?.deleteFailureOnce && !reminderDeleteAttempts.current.has(id)) {
      reminderDeleteAttempts.current.add(id);
      return { ok: false };
    }
    const operatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    setReminderRecords((records) => records.map((reminder) => {
      if (reminder.id !== id) return reminder;
      const occurrences = reminder.occurrences || [];
      const historicalOccurrences = occurrences.filter((item) => item.status !== "未到时间");
      return {
        ...reminder,
        deletedBy: "赵亚男",
        deletedAt: operatedAt,
        stoppedFutureCount: occurrences.length - historicalOccurrences.length,
        occurrences: historicalOccurrences,
      };
    }));
    return { ok: true };
  };

  const retryEmergencyNotification = (eventId, notificationId) => {
    const retriedAt = "2026-07-28 10:18:30";
    setEmergencyHelpEvents((events) => events.map((event) => {
      if (event.id !== eventId) return event;
      const target = event.notifications.find((item) => item.id === notificationId);
      const notifications = event.notifications.map((item) => item.id === notificationId ? { ...item, deliveryStatus: "已送达", retryCount: item.retryCount + 1, failureReason: "", lastAttemptAt: retriedAt } : item);
      return {
        ...event,
        notifications,
        timeline: [...event.timeline, { time: "10:18:30", title: "失败联系人已重新通知", detail: `${target?.name || "联系人"}已补发成功，本次为第 ${(target?.retryCount || 0) + 1} 次重试` }],
      };
    }));
  };

  const saveEmergencyProcessing = (eventId, input) => {
    setEmergencyHelpEvents((events) => events.map((event) => {
      if (event.id !== eventId || event.status !== "处理中") return event;
      return {
        ...event,
        result: input.result,
        timeline: [...event.timeline, { time: "10:21:18", title: "处理信息已更新", detail: "赵亚男更新处理说明" }],
      };
    }));
  };

  const completeEmergencyEvent = (eventId, input) => {
    const completedAt = "2026-07-28 10:22:16";
    setEmergencyHelpEvents((events) => events.map((event) => {
      if (event.id !== eventId || event.status !== "处理中") return event;
      const timeline = [...event.timeline];
      const deliveredNotifications = event.notifications.filter((item) => item.deliveryStatus === "已送达");
      const failedNotifications = event.notifications.filter((item) => item.deliveryStatus === "发送失败");
      const viewedNotifications = event.notifications.filter((item) => item.viewedAt);
      if (event.notifications.length && !timeline.some((item) => item.title.includes("通知"))) {
        const notificationTitle = failedNotifications.length
          ? (deliveredNotifications.length ? "部分通知失败" : "子女通知失败")
          : "子女通知已送达";
        timeline.push({ time: (event.notifications[0].lastAttemptAt || completedAt).slice(-8), title: notificationTitle, detail: getEmergencyNotificationResult(event) });
      }
      if (viewedNotifications.length && !timeline.some((item) => item.title === "子女已查看")) {
        timeline.push({ time: viewedNotifications[0].viewedAt.slice(-8), title: "子女已查看", detail: `${viewedNotifications.map((item) => item.name).join("、")}已查看本次在线协助进度` });
      }
      return {
        ...event,
        status: "已完成",
        result: input.result,
        childResult: { status: "已同步", resultSummary: input.result, callCenterNote: event.callCenter.note || "", publishedAt: completedAt },
        completedAt,
        completedBy: "赵亚男",
        timeline: [...timeline, { time: "10:22:16", title: "呼叫中心提交处理结果", detail: `赵亚男完成处理，结果已同步给已绑定子女：${input.result}` }],
      };
    }));
  };

  const saveRecommendationStrategy = (strategy) => {
    const { scheduleDate, ...savedStrategy } = strategy;
    const nextSyncEnabled = Boolean(savedStrategy.enabled);
    if (savedStrategy.type === "activity") {
      const activity = communityActivities.find(item => item.id === savedStrategy.activityId && item.projectId === currentProject?.id);
      if (savedStrategy.projectId !== currentProject?.id || ((!savedStrategy.id || nextSyncEnabled) && !isCommunityActivityRecommendationSource(activity, currentProject?.id))) {
        return { ok: false, message: "请选择当前社区已发布且未结束的活动。" };
      }
      if (recommendationStrategies.some(item => item.type === "activity" && item.activityRecommendationConfigured && item.projectId === savedStrategy.projectId && item.activityId === savedStrategy.activityId && item.id !== savedStrategy.id)) {
        return { ok: false, message: "该活动已有推荐计划，请编辑原计划。" };
      }
    }
    let savedItemId = savedStrategy.id;
    if (savedStrategy.id) {
      const linkedSource = recommendationStrategies.find((item) => item.id === savedStrategy.id);
      setRecommendationStrategies((items) => items.reduce((result, item) => {
        const sameSource = linkedSource?.type !== "activity" && linkedSource?.sourceId && item.sourceId === linkedSource.sourceId && item.type === linkedSource.type;
        if (sameSource && item.id !== savedStrategy.id) return result;
        result.push(item.id === strategy.id ? { ...item, ...savedStrategy, enabled: nextSyncEnabled && (item.type === "activity" || !item.sourceUnavailable), sourceSyncEnabled: nextSyncEnabled, sourceManaged: Boolean(linkedSource?.sourceId) } : item);
        return result;
      }, []));
    } else {
      const linkedSource = ["third_party_entertainment", "activity"].includes(savedStrategy.type) ? null : findSourceRecommendation(recommendationStrategies, savedStrategy.sourceId, savedStrategy.type);
      if (linkedSource) {
        savedItemId = linkedSource.id;
        setRecommendationStrategies((items) => items.reduce((result, item) => {
          const sameSource = item.sourceId === savedStrategy.sourceId && item.type === savedStrategy.type;
          if (sameSource && item.id !== linkedSource.id) return result;
          result.push(item.id === linkedSource.id ? { ...item, ...savedStrategy, enabled: nextSyncEnabled && !item.sourceUnavailable, sourceSyncEnabled: nextSyncEnabled, sourceManaged: true } : item);
          return result;
        }, []));
      } else {
        const nextNumber = Math.max(0, ...recommendationStrategies.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
        savedItemId = `REC-${String(nextNumber).padStart(3, "0")}`;
        setRecommendationStrategies((items) => {
          const nextOrder = Math.max(0, ...items.filter((item) => (item.projectId || "PRJ-001") === savedStrategy.projectId).map((item) => Number(item.displayOrder) || 0)) + 1;
          return [{ ...savedStrategy, id: savedItemId, displayOrder: nextOrder, createdAt: savedStrategy.createdAt || recommendationMockNow }, ...items];
        });
      }
      if (scheduleDate) setRecommendationCalendarInsert({ itemId: savedItemId, date: scheduleDate, token: `${savedItemId}-${scheduleDate}-${Date.now()}` });
    }
    const sourceRecommendationFields = { syncToRecommendation: nextSyncEnabled, recommendationStartsAt: savedStrategy.startsAt, recommendationEndsAt: savedStrategy.endsAt };
    if (["announcement", "life_info", "alert"].includes(savedStrategy.type)) setSafetyNews((items) => items.map((item) => item.id === savedStrategy.sourceId ? { ...item, ...sourceRecommendationFields } : item));
    setDrawer(null);
  };

  const toggleRecommendationStrategy = (id) => {
    const target = recommendationStrategies.find((item) => item.id === id);
    if (!target) return;
    if (target.type === "activity") {
      if (target.activityRecommendationConfigured && target.enabled) {
        setRecommendationStrategies(items => items.map(item => item.id === id ? { ...item, enabled: false, sourceSyncEnabled: false } : item));
        return;
      }
      const activity = scopedCommunityActivities.find(item => item.id === (target.activityId || target.sourceId));
      const { publishAt, endAt } = communityActivitySourceBounds(activity);
      if (!target.activityRecommendationConfigured || !isCommunityActivityRecommendationSource(activity, target.projectId) || target.startsAt >= endAt || target.endsAt < publishAt) {
        setDrawer({ kind: "recommendation", record: scopedRecommendationStrategies.find(item => item.id === id) });
        return;
      }
      setRecommendationStrategies(items => items.map(item => item.id === id ? { ...item, enabled: true, sourceSyncEnabled: true } : item));
      return;
    }
    const nextSyncEnabled = !(target.sourceSyncEnabled ?? target.enabled);
    setRecommendationStrategies((items) => items.map((item) => item.id === id || (target.sourceId && item.sourceId === target.sourceId && item.type === target.type) ? { ...item, enabled: nextSyncEnabled && !item.sourceUnavailable, sourceSyncEnabled: nextSyncEnabled } : item));
    if (["announcement", "life_info", "alert"].includes(target.type)) setSafetyNews((items) => items.map((item) => item.id === target.sourceId ? { ...item, syncToRecommendation: nextSyncEnabled } : item));
  };

  const deleteRecommendationStrategy = async (id) => {
    const target = recommendationStrategies.find((item) => item.id === id);
    if (!target) return { ok: false, message: "推荐计划不存在或已被删除，请刷新后重试。" };
    setRecommendationStrategies((items) => items.filter((item) => item.id !== id));
    if (["announcement", "life_info", "alert"].includes(target.type)) setSafetyNews((items) => items.map((item) => item.id === target.sourceId ? { ...item, syncToRecommendation: false } : item));
    return { ok: true };
  };

  const saveCommunityStaff = (record) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    if (record.id) {
      setCommunityStaff((items) => items.map((item) => item.id === record.id ? { ...item, ...record, projectId: item.projectId, updatedAt } : item));
    } else {
      const nextNumber = Math.max(0, ...communityStaff.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
      setCommunityStaff((items) => [...items, { ...record, projectId: currentProject.id, id: `STF-${String(nextNumber).padStart(3, "0")}`, updatedAt }]);
    }
    setDrawer(null);
  };

  const deleteCommunityStaff = (id) => {
    setCommunityStaff((items) => {
      const target = items.find((item) => item.id === id);
      if (!target) return items;
      const remainingProjectItems = items
        .filter((item) => item.projectId === target.projectId && item.id !== id)
        .sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id));
      const orderById = new Map(remainingProjectItems.map((item, index) => [item.id, index + 1]));
      return items.filter((item) => item.id !== id).map((item) => orderById.has(item.id) ? { ...item, displayOrder: orderById.get(item.id) } : item);
    });
  };

  const moveCommunityStaff = (id, offset) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    setCommunityStaff((items) => {
      const ordered = items.filter((item) => item.projectId === currentProject.id).sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id));
      const index = ordered.findIndex((item) => item.id === id);
      const nextIndex = Math.min(Math.max(index + offset, 0), ordered.length - 1);
      if (index < 0 || index === nextIndex) return items;
      const [moved] = ordered.splice(index, 1);
      ordered.splice(nextIndex, 0, moved);
      const orderById = new Map(ordered.map((item, orderIndex) => [item.id, orderIndex + 1]));
      return items.map((item) => orderById.has(item.id) ? { ...item, displayOrder: orderById.get(item.id), updatedAt: item.id === id ? updatedAt : item.updatedAt } : item);
    });
  };

  const syncRecommendationSource = (source, recommendationType, sourceAvailable) => {
    if (!source?.id || !recommendationType) return;
    const shouldSync = Boolean(source.syncToRecommendation);
    setRecommendationStrategies((items) => {
      const linked = findSourceRecommendation(items, source.id, recommendationType);
      if (!linked && (!shouldSync || !sourceAvailable)) return items;
      const publishedAt = source.publishedAt || source.publishAt || recommendationMockNow;
      const automaticValidity = createAutomaticRecommendationValidity(publishedAt);
      const startsAt = normalizeRecommendationSourceDateTime(source.recommendationStartsAt || linked?.startsAt || automaticValidity.recommendationStartsAt);
      const endsAt = normalizeRecommendationSourceDateTime(source.recommendationEndsAt || linked?.endsAt || automaticValidity.recommendationEndsAt, true);
      const projectId = source.projectId || currentProject.id;
      const sourceFields = {
        projectId,
        name: source.title,
        type: recommendationType,
        sourceId: source.id,
        sourceName: source.title,
        sourceUpdatedAt: source.updatedAt || source.publishedAt || source.publishAt || recommendationMockNow.replace("T", " "),
        startsAt,
        endsAt,
        enabled: shouldSync && sourceAvailable,
        sourceUnavailable: !sourceAvailable,
        sourceSyncEnabled: shouldSync,
        sourceStatus: getCommunityContentStatus(source),
        sourceManaged: true,
      };
      if (linked) return items.reduce((result, item) => {
        const sameSource = item.sourceId === source.id && item.type === recommendationType;
        if (sameSource && item.id !== linked.id) return result;
        result.push(item.id === linked.id ? { ...item, ...sourceFields, sourceManaged: true } : item);
        return result;
      }, []);
      const nextNumber = Math.max(0, ...items.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
      const publishDay = startsAt.slice(0, 10);
      const sameCommunityDayItems = items.filter((item) => (
        (item.projectId || "PRJ-001") === projectId
        && normalizeRecommendationSourceDateTime(item.createdAt).slice(0, 10) === publishDay
      ));
      const nextOrder = Math.max(0, ...sameCommunityDayItems.map((item) => Number(item.displayOrder) || 0)) + 1;
      return [...items, { ...sourceFields, id: `REC-${String(nextNumber).padStart(3, "0")}`, displayOrder: nextOrder, durationSeconds: 20, afterView: "continue", createdAt: startsAt }];
    });
  };

  const saveSafetyNews = (record) => {
    const created = !record.id;
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    let savedRecord;
    if (record.id) {
      const existingRecord = safetyNews.find((item) => item.id === record.id);
      savedRecord = {
        ...existingRecord,
        ...record,
        syncToRecommendation: existingRecord?.syncToRecommendation,
        recommendationStartsAt: existingRecord?.recommendationStartsAt,
        recommendationEndsAt: existingRecord?.recommendationEndsAt,
        updatedAt,
      };
      setSafetyNews((items) => items.map((item) => item.id === record.id ? savedRecord : item));
    } else {
      const nextNumber = Math.max(0, ...safetyNews.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
      const publishAt = record.publishAt || communityContentMockNow;
      savedRecord = {
        ...record,
        projectId: currentProject.id,
        communityId: communityLifeMock.communities.find((item) => item.projectId === currentProject.id)?.communityId || currentProject.id,
        id: `SAF-${String(nextNumber).padStart(3, "0")}`,
        status: "已发布",
        publishAt,
        syncToRecommendation: Boolean(record.syncToRecommendation),
        updatedAt,
      };
      setSafetyNews((items) => [savedRecord, ...items]);
    }
    if (savedRecord.type === "社区公告") upsertSharedCommunityAnnouncement(safetyNewsToSharedAnnouncement(savedRecord));
    if (created) syncRecommendationSource(savedRecord, recommendationTypeByCommunityContent[savedRecord.type], isCommunityContentAvailable(savedRecord));
    if (created && savedRecord.type === "社区公告") completeOverviewQuickAction("社区公告已新增，运营概览已刷新");
    setDrawer(null);
  };

  const changeSafetyNewsStatus = (id, status) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    const source = safetyNews.find((item) => item.id === id);
    if (!source) return;
    const next = { ...source, status, publishAt: status === "已发布" ? communityContentMockNow : source.publishAt, updatedAt };
    setSafetyNews((items) => items.map((item) => item.id === id ? next : item));
    if (next.type === "社区公告") setSharedCommunityAnnouncementStatus(next.id, status === "已停用" ? "disabled" : "published", updatedAt, next.publishAt);
    syncRecommendationSource(next, recommendationTypeByCommunityContent[next.type], status === "已发布" && isCommunityContentAvailable(next));
  };

  const addCommunityTopicComment = async (topicId, content) => {
    const topic = communityTopics.find((item) => item.id === topicId);
    if (!topic) throw new Error("未找到当前话题，请刷新后重试");
    if (topic.status !== "open") throw new Error("话题已关闭，不能继续评论");
    const createdAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    const nextNumber = Math.max(0, ...topicComments.map((item) => Number(`${item.id}`.match(/(\d+)$/)?.[1]) || 0)) + 1;
    setTopicComments((items) => [...items, {
      id: `COMMENT-${String(nextNumber).padStart(3, "0")}`,
      topicId,
      projectId: topic.projectId,
      communityId: topic.communityId,
      authorType: "admin",
      authorId: currentCommunityMember?.id || "ADMIN-CURRENT",
      authorName: currentCommunityMember?.name || "当前运营人员",
      content,
      createdAt,
    }]);
    setCommunityTopics((items) => items.map((item) => item.id === topicId ? { ...item, commentCount: Number(item.commentCount || 0) + 1 } : item));
  };

  const createCommunityTopic = async (input) => {
    if (communityTopicScenario === "createFailure") throw new Error("发布失败，已保留填写内容，请重试");
    const now = new Date();
    const publishedAt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(now);
    const nextNumber = Math.max(0, ...communityTopics.map((item) => Number(`${item.id}`.match(/(\d+)$/)?.[1]) || 0)) + 1;
    const creationOrder = Math.max(0, ...communityTopics.map((item) => Number(item.creationOrder) || 0)) + 1;
    const nextTopic = normalizeCommunityTopic({
      ...input,
      id: `TOPIC-${String(nextNumber).padStart(3, "0")}`,
      initiatorType: "admin",
      initiatorId: currentCommunityMember?.id || "ADMIN-CURRENT",
      initiatorName: currentCommunityMember?.name || "当前运营人员",
      commentCount: 0,
      createdAt: publishedAt,
      publishedAt,
      creationOrder,
      status: "open",
    });
    setCommunityTopics((items) => [nextTopic, ...items]);
    setCommunityTopicScenario("normal");
    setDrawer(null);
    setCommunityTopicToast("话题发布成功");
  };

  const closeCommunityTopic = async (id, reason) => {
    if (communityTopicScenario === "closeFailure") throw new Error("关闭失败，请检查网络后重试");
    const topic = communityTopics.find((item) => item.id === id);
    if (!topic) throw new Error("未找到当前话题，请刷新后重试");
    if (topic.status !== "open") throw new Error("话题已关闭，无需重复操作");
    const closedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    setCommunityTopics((items) => items.map((item) => item.id === id ? { ...item, status: "closed", closedReason: reason, closedBy: currentCommunityMember?.name || "当前运营人员", closedAt } : item));
    setDrawer((current) => current?.kind === "communityTopicDetail" ? { ...current, topicId: id } : current);
  };

  const saveServiceCategory = (category) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    if (category.id) {
      setServiceCategories((items) => items.map((item) => item.id === category.id ? { ...item, ...category, updatedAt } : item));
      setServiceCatalog((items) => items.map((item) => item.categoryCode === category.code ? { ...item, category: category.name, categoryName: category.name, updatedAt } : item));
    } else {
      const customNumbers = serviceCategories.map((item) => Number(`${item.code}`.match(/^custom-(\d+)$/)?.[1]) || 0);
      const nextNumber = Math.max(0, ...customNumbers) + 1;
      const suffix = String(nextNumber).padStart(3, "0");
      setServiceCategories((items) => [...items, {
        ...category,
        id: `SC-CUSTOM-${suffix}`,
        code: `custom-${suffix}`,
        status: "启用",
        description: "",
        displayOrder: Math.max(0, ...items.map((item) => Number(item.displayOrder) || 0)) + 1,
        availableServiceCount: 0,
        updatedAt,
      }]);
    }
    setDrawer(null);
  };

  const toggleServiceCategory = (id) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    setServiceCategories((items) => items.map((item) => item.id === id ? { ...item, status: item.status === "启用" ? "已停用" : "启用", updatedAt } : item));
  };

  const deleteServiceCategory = (id) => {
    const category = serviceCategories.find((item) => item.id === id);
    if (!category) return;
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    setServiceCategories((items) => items.filter((item) => item.id !== id));
    setServiceCatalog((items) => items.map((item) => item.categoryId === category.code || item.categoryCode === category.code
      ? { ...item, categoryId: null, categoryCode: "", category: "", categoryName: "", updatedAt }
      : item));
  };

  const saveServiceCatalogItem = (service) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    const category = serviceCategories.find((item) => item.code === service.categoryId);
    const normalizedService = normalizeServiceCatalogItem({
      ...service,
      categoryId: service.categoryId || null,
      categoryCode: service.categoryId || service.categoryCode || "",
      category: category?.name || service.category || "",
      categoryName: category?.name || service.categoryName || "",
      updatedAt,
    });
    if (service.id) {
      setServiceCatalog((items) => items.map((item) => item.id === service.id ? { ...item, ...normalizedService } : item));
    } else {
      const nextNumber = Math.max(0, ...serviceCatalog.map((item) => Number(item.id.match(/custom-(\d+)$/)?.[1]) || 0)) + 1;
      const id = `srv-custom-${String(nextNumber).padStart(3, "0")}`;
      setServiceCatalog((items) => [...items, normalizeServiceCatalogItem({ ...normalizedService, id, status: "启用", displayOrder: Math.max(0, ...items.map((item) => Number(item.displayOrder || 0))) + 1 })]);
    }
    setDrawer(null);
  };

  const toggleServiceCatalogItem = (id) => {
    const updatedAt = new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-");
    setServiceCatalog((items) => items.map((item) => item.id === id ? { ...item, status: item.status === "启用" ? "停用" : "启用", updatedAt } : item));
  };

  const saveCommunityActivity = (activity) => {
    const created = !activity.id;
    const publishedAt = formatLocalDateTimeValue(new Date()).replace("T", " ");
    let savedActivity;
    if (activity.id) {
      savedActivity = normalizeCommunityActivityScope({ ...communityActivities.find((item) => item.id === activity.id), ...activity });
      setCommunityActivities((items) => items.map((item) => item.id === activity.id ? savedActivity : item));
    } else {
      const nextNumber = Math.max(0, ...communityActivities.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
      savedActivity = normalizeCommunityActivityScope({
        ...activity,
        projectId: currentProject.id,
        isOffline: false,
        id: `ACT-${String(nextNumber).padStart(3, "0")}`,
        createdAt: publishedAt,
        publishedAt,
      });
      setCommunityActivities((items) => [savedActivity, ...items]);
    }
    if (created) completeOverviewQuickAction("社区活动已发布，运营概览已刷新");
    setDrawer(null);
  };

  const addCommunityActivityCategory = (name) => {
    const createdCategory = {
      id: `ACT-SCOPE-${currentProject.id}-${Date.now()}`,
      projectId: currentProject.id,
      name,
      createdAt: formatLocalDateTimeValue(new Date()).replace("T", " "),
    };
    setCustomActivityScopes((items) => [...items, createdCategory]);
    return createdCategory;
  };

  const unpublishCommunityActivity = (id) => {
    const source = communityActivities.find((item) => item.id === id);
    if (!source) return;
    setCommunityActivities((items) => items.map((item) => item.id === id ? { ...item, isOffline: true } : item));
  };

  const restoreCommunityActivity = (id) => {
    const source = communityActivities.find((item) => item.id === id);
    if (!source) return;
    setCommunityActivities((items) => items.map((item) => item.id === id ? { ...item, isOffline: false } : item));
  };

  const setCommunityActivityLiveMockState = (id, liveMockState) => {
    setCommunityActivities((items) => items.map((item) => item.id === id ? { ...item, liveMockState } : item));
  };

  const saveProject = (nextProject, adminMember) => {
    if (nextProject.id) {
      setProjects((items) => items.map((project) => project.id === nextProject.id ? nextProject : project));
      setElderlyRecords((records) => records.map((record) => {
        const previousProject = projects.find((project) => project.id === nextProject.id);
        return previousProject && (record.project === previousProject.name || record.community === previousProject.name) ? { ...record, project: nextProject.name, community: nextProject.name } : record;
      }));
      if (adminMember) {
        setCommunityMembers((items) => {
          if (adminMember.id) return items.map((member) => member.id === adminMember.id ? { ...member, ...adminMember, projectId: nextProject.id, roleId: `ROLE-${nextProject.id}-ADMIN` } : member);
          const nextMemberNumber = Math.max(0, ...items.map((member) => Number(member.id.split("-").pop()) || 0)) + 1;
          return [...items, { ...adminMember, id: `USR-${String(nextMemberNumber).padStart(3, "0")}`, projectId: nextProject.id, roleId: `ROLE-${nextProject.id}-ADMIN`, lastLogin: "从未登录" }];
        });
      }
    } else {
      const nextNumber = Math.max(...projects.map((project) => Number(project.id.split("-").pop()))) + 1;
      const projectId = `PRJ-${String(nextNumber).padStart(3, "0")}`;
      setProjects((items) => [...items, { ...nextProject, id: projectId, status: "启用" }]);
      setRoles((items) => [...items, ...createCommunityRoles(projectId)]);
      setCommunityMembers((items) => {
        const nextMemberNumber = Math.max(0, ...items.map((member) => Number(member.id.split("-").pop()) || 0)) + 1;
        return [...items, { ...adminMember, id: `USR-${String(nextMemberNumber).padStart(3, "0")}`, projectId, roleId: `ROLE-${projectId}-ADMIN`, lastLogin: "从未登录" }];
      });
    }
  };

  const toggleProject = async (id) => {
    const project = projects.find((item) => item.id === id);
    if (!project) throw new Error("社区不存在或已被移除，请刷新后重试。");
    const previousStatus = project.status;
    const nextStatus = previousStatus === "启用" ? "停用" : "启用";
    const operatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    if (project.statusChangeFailureOnce) {
      setProjects((items) => items.map((item) => item.id === id ? { ...item, statusChangeFailureOnce: false } : item));
      setOperationLogs((items) => [{ id: `LOG-${Date.now()}`, time: operatedAt, operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "项目与社区", action: nextStatus === "停用" ? "停用" : "启用", target: project.name, summary: `${nextStatus}社区运营入口`, result: "失败", client: "10.10.2.18 · Chrome / macOS", before: `状态：${previousStatus}`, after: "无变更", failureReason: "状态更新失败，请重试" }, ...items]);
      throw new Error("状态更新失败，原状态已保留，请重试。");
    }
    setProjects((items) => items.map((item) => item.id === id ? { ...item, status: nextStatus } : item));
    setOperationLogs((items) => [{ id: `LOG-${Date.now()}`, time: operatedAt, operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module: "项目与社区", action: nextStatus === "停用" ? "停用" : "启用", target: project.name, summary: `${nextStatus}社区运营入口`, result: "成功", client: "10.10.2.18 · Chrome / macOS", before: `状态：${previousStatus}`, after: `状态：${nextStatus}`, failureReason: "" }, ...items]);
  };

  const saveCommunityMember = (member) => {
    if (member.id) {
      setCommunityMembers((items) => items.map((item) => item.id === member.id ? { ...item, ...member } : item));
      return;
    }
    const nextNumber = Math.max(0, ...communityMembers.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
    setCommunityMembers((items) => [...items, { ...member, id: `USR-${String(nextNumber).padStart(3, "0")}`, lastLogin: "从未登录" }]);
  };

  const toggleCommunityMember = (id, nextStatus) => {
    setCommunityMembers((items) => items.map((member) => member.id === id ? { ...member, status: nextStatus || (member.status === "已启用" ? "已停用" : "已启用") } : member));
  };

  const addAdminAuditLog = ({ module, action, target, summary, before, after }) => {
    const operatedAt = new Date().toLocaleString("zh-CN", { hour12: false }).replaceAll("/", "-");
    setOperationLogs((items) => [{ id: `LOG-${Date.now()}`, time: operatedAt, operator: "赵亚男", accountRole: "platform.admin / 平台管理员", module, action, target, summary, result: "成功", client: "10.10.2.18 · Chrome / macOS", before, after, failureReason: "" }, ...items]);
  };

  const saveRole = (role) => {
    if (role.id) {
      setRoles((items) => items.map((item) => item.id === role.id ? { ...item, ...role } : item));
      return;
    }
    const nextNumber = Math.max(0, ...roles.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
    setRoles((items) => [...items, { ...role, id: `ROLE-CUSTOM-${String(nextNumber).padStart(3, "0")}` }]);
  };

  const toggleRole = (id) => {
    setRoles((items) => items.map((role) => role.id === id ? { ...role, status: role.status === "已启用" ? "已停用" : "已启用" } : role));
  };

  const deleteRole = (id) => {
    setRoles((items) => items.filter((role) => role.id !== id));
  };

  const unbindTablet = (tabletId) => {
    const currentDevice = tabletDevices.find((device) => device.id === tabletId);
    const targetRecord = elderlyRecords.find((record) => record.id === tabletTarget?.id);
    if (!currentDevice || !targetRecord || currentDevice.boundElderlyId !== targetRecord.id || currentDevice.projectId !== targetRecord.projectId) {
      return { ok: false, message: "绑定关系与所属社区不一致。" };
    }
    if (currentDevice?.unbindFailureOnce) {
      setTabletDevices((devices) => devices.map((device) => device.id === tabletId ? { ...device, unbindFailureOnce: false } : device));
      return { ok: false, message: "解绑失败，当前网络异常。" };
    }
    setTabletDevices((devices) => devices.map((device) => device.id === tabletId ? { ...device, projectId: "", boundElderlyId: null, boundAt: "", bindingStatus: "待绑定", onlineStatus: "离线", lastOnline: "尚未上线" } : device));
    setTabletTarget(null);
    return { ok: true };
  };

  const applyElderlyScenario = (scenario) => {
    const contractElderly = elderlyRecords.find((item) => item.id === "SG-E-000125") || elderlyRows.find((item) => item.id === "SG-E-000125");
    const boundElderly = elderlyRecords.find((item) => item.id === "SG-E-000128") || elderlyRows.find((item) => item.id === "SG-E-000128");
    const scenarioDeviceId = "TAB-SG-20260032";
    const openTabletDetail = () => {
      setElderlyDetailInitialTab("tablet");
      setElderlyDetailId(contractElderly.id);
      setTabletTarget(null);
    };
    setElderlyScenario(scenario);
    setPlatformMode("community");
    setActive("elderly");
    setElderlyDetailId(null);
    setDrawer(null);
    setDeviceDrawer(null);
    if (scenario === "tabletUnbound" || scenario === "normal") {
      setTabletDevices((devices) => devices.map((device) => device.id === scenarioDeviceId ? { ...device, projectId: "PRJ-001", boundElderlyId: null, boundAt: "", bindingStatus: "待绑定", onlineStatus: "离线", lastOnline: "尚未上线" } : device));
      if (scenario === "tabletUnbound") openTabletDetail();
      return;
    }
    if (scenario === "tabletActivated" || scenario === "activationSuccess") {
      setTabletDevices((devices) => devices.map((device) => device.id === scenarioDeviceId ? { ...device, projectId: "PRJ-001", boundElderlyId: contractElderly.id, boundAt: tabletActivationMock.completedAt, operator: tabletActivationMock.operator, bindingStatus: "已绑定", onlineStatus: "在线", lastOnline: "刚刚" } : device));
      openTabletDetail();
      return;
    }
    if (scenario === "unbindFailure") {
      setTabletDevices((devices) => devices.map((device) => device.id === "TAB-SG-20260031" ? { ...device, boundElderlyId: "SG-E-000128", bindingStatus: "已绑定", onlineStatus: "在线", unbindFailureOnce: true, unbindFailureVisible: false } : device));
      setTabletTarget(boundElderly);
      return;
    }
    setTabletTarget(null);
  };

  const unlinkFamilyRelation = (relationId) => {
    setFamilyRelations((items) => items.map((item) => item.id === relationId && item.status === "正常" ? { ...item, status: "已解除" } : item));
  };

  const applyTabletOtaUpgrade = ({ deviceId, packageType, targetVersion, versionStatus }) => {
    setTabletDevices((devices) => devices.map((device) => device.id !== deviceId ? device : {
      ...device,
      ...(packageType === "ROM" ? { romVersion: targetVersion } : { apkVersion: targetVersion, currentVersion: targetVersion }),
      versionStatus,
      lastOnline: device.onlineStatus === "在线" ? "刚刚" : device.lastOnline,
    }));
  };

  const savePlatformTabletDevice = async (device) => {
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    if (tabletDetailScenario === "platformCreateFailure") throw new Error("新增失败，请重试。已填写内容将继续保留。");
    if (tabletDevices.some((item) => String(item.sn).toUpperCase() === device.sn.toUpperCase())) throw new Error("设备 SN 已存在，请检查后重试。");
    const nextNumber = Math.max(0, ...tabletDevices.map((item) => Number(String(item.id || "").match(/(\d+)$/)?.[1]) || 0)) + 1;
    const createdDevice = { ...device, id: `TAB-SG-${String(nextNumber).padStart(8, "0")}` };
    setTabletDevices((devices) => [createdDevice, ...devices]);
    return createdDevice;
  };

  const saveSensorDevice = (device) => {
    const nextNumber = Math.max(0, ...sensorDevices.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
    setSensorDevices((devices) => [...devices, { ...device, id: `SEN-SG-${String(nextNumber).padStart(6, "0")}` }]);
    setElderlyRecords((records) => records.map((record) => {
      if (record.id !== device.elderlyId) return record;
      const match = String(record.device).match(/(\d+)\s*\/\s*(\d+)/);
      const online = match ? Number(match[1]) + 1 : 1;
      const total = match ? Number(match[2]) + 1 : 1;
      return { ...record, rooms: [...new Set([...(record.rooms || []), device.room])], device: `${online} / ${total} 在线`, updatedAt: "2026-07-17 11:20" };
    }));
    setDeviceDrawer(null);
  };

  const moveSensorRoom = (sensorId, room) => {
    const sensor = sensorDevices.find((item) => item.id === sensorId);
    setSensorDevices((devices) => devices.map((item) => item.id === sensorId ? { ...item, room, lastReport: "刚刚" } : item));
    if (sensor?.elderlyId) setElderlyRecords((records) => records.map((record) => record.id === sensor.elderlyId ? { ...record, rooms: [...new Set([...(record.rooms || []), room])], updatedAt: "2026-07-17 11:20" } : record));
    setDeviceDrawer(null);
  };

  const unbindSensor = (sensorId) => {
    const sensor = sensorDevices.find((item) => item.id === sensorId);
    setSensorDevices((devices) => devices.map((item) => item.id === sensorId ? { ...item, elderlyId: null, room: "", installStatus: "已解绑", onlineStatus: "停用", lastActivity: "—" } : item));
    if (sensor?.elderlyId) setElderlyRecords((records) => records.map((record) => {
      if (record.id !== sensor.elderlyId) return record;
      const match = String(record.device).match(/(\d+)\s*\/\s*(\d+)/);
      if (!match) return record;
      const online = Math.max(0, Number(match[1]) - (sensor.onlineStatus === "在线" ? 1 : 0));
      const total = Math.max(0, Number(match[2]) - 1);
      return { ...record, device: total ? `${online} / ${total} 在线` : "待安装", updatedAt: "2026-07-17 11:20" };
    }));
    setDeviceDrawer(null);
  };

  const saveElderlySpaces = (rooms) => {
    setElderlyRecords((records) => records.map((record) => record.id === spaceTarget.id ? { ...record, rooms, updatedAt: "2026-07-17 14:20" } : record));
    setSpaceTarget(null);
  };

  return (
    <div className={`app-shell admin-style-theme ${collapsed ? "collapsed" : ""} ${platformMode === "platform" ? "platform-mode" : "community-mode"}`}>
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><img className="brand-logo" src={u2gLogo} alt="U2G"/></div><div className="brand-copy"><strong>U2G 乐龄服务平台</strong><span>{platformMode === "platform" ? "平台管理端" : "社区运营端"}</span></div></div>
        <nav>{visibleMenuGroups.map((group) => <div className="menu-group" key={group.label}><div className="menu-label">{group.label}</div>{group.items.map((item) => { const Icon = item.icon; return <button title={item.label} className={safeActive === item.key ? "active" : ""} key={item.key} onClick={() => requestModuleNavigation(item.key)}><Icon size={18}/><span>{item.label}</span>{item.key === "serviceCommunication" && serviceCommunicationUnread > 0 && <em className="menu-unread-badge" aria-label={`${serviceCommunicationUnread} 条未读消息`}>{serviceCommunicationUnread > 99 ? "99+" : serviceCommunicationUnread}</em>}{safeActive === item.key && <i/>}</button>; })}</div>)}</nav>
        <div className="sidebar-footer"><button onClick={() => setCollapsed(!collapsed)}><Menu size={18}/><span>收起菜单</span></button></div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-navigation">
            <div className="breadcrumb"><Home size={15}/><span>{platformMode === "platform" ? "平台管理端" : currentProject?.name}</span><ChevronRight size={14}/><b>{activeLabel}</b></div>
          </div>
          <div className="top-actions">
            <label className="top-context-select platform-context-select"><span>当前平台</span><select value={platformMode} onChange={(event) => switchPlatformMode(event.target.value)}><option value="community">社区运营端</option><option value="platform">平台管理端</option></select></label>
            {platformMode === "community" && <label className="top-context-select community-context-select"><span>当前社区</span><select value={currentProject?.id || ""} onChange={(event) => requestCommunitySwitch(event.target.value)}>{authorizedProjects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>}
            <button className="top-icon"><Bell size={18}/><i/></button><span className="divider"/><button className="profile"><span className="avatar">赵</span><span><b>赵亚男</b><small>{platformMode === "platform" ? "平台管理员" : "社区运营管理员"}</small></span><ChevronDown size={14}/></button>
          </div>
        </header>
        <main className="content">
          {safeActive !== "overview" && overviewContext && <div className="overview-filter-context"><div><SlidersHorizontal size={16}/><span>来自运营概览</span><b>{overviewContext}</b></div><button type="button" onClick={() => setOverviewContext("")}>清除条件</button></div>}
          {safeActive === "platformOverview"
            ? <PlatformOverview projects={projects} elderlyRecords={elderlyRecords} tablets={tabletDevices} sensors={sensorDevices} familyRelations={familyRelations} serviceRecords={serviceBookings} members={communityMembers} scenario={platformOverviewScenario} onSaveProject={saveProject} onOpenPlatformDevices={() => setActive("platformTabletDevices")} onOpenPlatformOta={() => setActive("tabletOta")} onOpenProject={(projectId) => openCommunityModule(projectId, "overview")}/>
            : safeActive === "overview"
            ? <Overview onNavigate={navigateFromOverview} onQuickAction={openOverviewQuickAction} quickPermissions={overviewQuickPermissions} scenario={overviewScenario} resetSignal={acceptanceResetSignal} scope={{ name: currentProject?.name || "未选择社区", project: currentProject?.name || "未选择社区" }} records={scopedElderlyRecords} relativeAccounts={scopedRelativeAccounts} familyRelations={familyRelations.filter((relation) => scopedElderlyIds.has(relation.elderlyId))} tablets={scopedTabletDevices} sensors={scopedSensorDevices} reminders={scopedReminderRecords.filter((reminder) => !reminder.deletedAt)} activities={communityActivityRecords} serviceRecords={scopedServiceBookings}/>
            : safeActive === "elderlyDataDashboard"
              ? <ElderlyDataDashboardPage communityName={currentProject?.name || "未选择社区"} records={scopedElderlyRecords} tablets={scopedTabletDevices} sensors={scopedSensorDevices} view={communityUsageView} onViewChange={setCommunityUsageView} inactivityRule={currentInactivityRule} onOpenElderly={(record) => navigateFromOverview({ page: "elderly", elderlyName: record.name, detailTab: "statistics", filter: `${currentProject?.name || "当前社区"} · ${record.name} · 数据统计` })}/>
            : safeActive === "platformElderly"
              ? <ElderlyPage records={elderlyRecords} tabletDevices={tabletDevices} projects={projects} showCommunity allowCreate={false} canEdit={Boolean(currentPlatformRole?.isAdmin || currentPlatformRole?.permissionMatrix?.platformElderly?.includes("edit"))} canBind={Boolean(currentPlatformRole?.isAdmin || currentPlatformRole?.permissionMatrix?.platformElderly?.includes("bind"))} onOpen={(mode, record) => { if (mode === "view") { setElderlyDetailInitialTab("profile"); setElderlyDetailId(record.id); } else setDrawer({ kind: "elderly", mode, record }); }} onManageTablet={setTabletTarget}/>
            : safeActive === "platformRelations"
              ? <RelativeArchivePage accounts={relativeAccounts} elderlyRecords={elderlyRecords} weatherLocations={weatherLocations} showCommunity onOpen={(account) => setRelativeDetailId(account.id)}/>
            : safeActive === "elderly"
              ? <ElderlyPage records={scopedElderlyRecords} tabletDevices={scopedTabletDevices} onOpen={(mode, record) => { if (mode === "view") { setElderlyDetailInitialTab("profile"); setElderlyDetailId(record.id); } else setDrawer({ kind: "elderly", mode, record }); }} onManageTablet={setTabletTarget}/>
              : safeActive === "relations"
                ? <RelativeArchivePage accounts={scopedRelativeAccounts} elderlyRecords={scopedElderlyRecords} weatherLocations={weatherLocations} onOpen={(account) => setRelativeDetailId(account.id)}/>
              : safeActive === "emergencyHelp"
                ? <EmergencyHelpPage events={scopedEmergencyEvents} elderlyRecords={scopedElderlyRecords} onOpen={(event) => setDrawer({ kind: "emergencyHelp", eventId: event.id })}/>
              : safeActive === "serviceCommunication"
                ? <ServiceCommunicationPage projectId={currentProject?.id} communityName={currentProject?.name || "当前社区"} conversations={serviceConversations} onConversationsChange={setServiceConversations} openConversationId={serviceCommunicationTargetId}/>
              : safeActive === "familyAlbums"
                ? <FamilyAlbumBatchManagementPage batches={scopedAlbumBatches} elderlyRecords={scopedElderlyRecords} relatives={scopedRelativeAccounts} onViewBatch={(batch) => setDrawer({ kind: "familyAlbumBatch", batchId: batch.id })}/>
              : safeActive === "recommendations"
                ? <RecommendationStrategyPage strategies={scopedRecommendationStrategies} activitySyncError={activityRecommendationSyncError} reminderPolicies={reminderPolicies.filter((item) => item.enabled && !item.queueExcluded)} communityName={currentProject?.name} acceptanceScenario={recommendationScenario} calendarInsert={recommendationCalendarInsert} onCreate={(presetDate) => setDrawer({ kind: "recommendation", presetDate })} onEdit={(record) => setDrawer({ kind: "recommendation", record })} onToggle={toggleRecommendationStrategy} onDelete={deleteRecommendationStrategy}/>
              : safeActive === "activities"
                ? <CommunityActivityPage records={communityActivityRecords} registrations={scopedRegistrations} activityCategories={scopedActivityCategories} communityName={currentProject?.name} loadError={communityActivityScenario === "loadError" ? "活动数据加载失败" : ""} onRetry={() => setCommunityActivityScenario("normal")} onCreate={() => setDrawer({ kind: "activity", mode: "edit" })} onView={(record) => setDrawer({ kind: "activity", mode: "view", record })} onEdit={(record) => setDrawer({ kind: "activity", mode: "edit", record })} onUnpublish={unpublishCommunityActivity} onRestore={restoreCommunityActivity} onViewRegistrations={(record) => setDrawer({ kind: "activityRegistrations", record })}/>
              : safeActive === "communityStaff"
                ? <CommunityStaffPage records={scopedCommunityStaff} communityName={currentProject?.name} onCreate={() => setDrawer({ kind: "communityStaff" })} onEdit={(record) => setDrawer({ kind: "communityStaff", record })} onDelete={deleteCommunityStaff} onMove={moveCommunityStaff}/>
              : safeActive === "communityTopics"
                ? <CommunityTopicPanel records={scopedCommunityTopics} contentRecords={scopedSafetyNews} scenario={communityTopicScenario} onRetry={() => setCommunityTopicScenario("normal")} onCreate={() => setDrawer({ kind: "communityTopicCreate" })} onView={(record) => setDrawer({ kind: "communityTopicDetail", topicId: record.id })} onCloseTopic={closeCommunityTopic}/>
              : communityContentTypeByMenu[safeActive]
                ? <SafetyNewsPage records={scopedSafetyNews} contentType={communityContentTypeByMenu[safeActive]} communityName={currentProject?.name} onCreate={() => setDrawer({ kind: "safety", mode: "edit", contentType: communityContentTypeByMenu[safeActive] })} onView={(record) => setDrawer({ kind: "safety", mode: "view", record, contentType: record.type })} onEdit={(record) => setDrawer({ kind: "safety", mode: "edit", record, contentType: record.type })} onStatusChange={changeSafetyNewsStatus}/>
              : safeActive === "services"
                ? <ServiceAssistanceRecordPage records={acceptanceMode && serviceRecordScenario !== "normal" ? [serviceRecordAcceptanceFixtures[serviceRecordScenario]] : platformMode === "platform" ? serviceBookings : scopedServiceBookings} elderlyRecords={platformMode === "platform" ? elderlyRecords : scopedElderlyRecords} projects={projects} communityName={currentProject?.name || "当前社区"} showCommunity={platformMode === "platform"} onOpen={(record) => setDrawer({ kind: "serviceAssistanceRecord", record })}/>
              : safeActive === "serviceCatalog" && platformMode === "platform"
                ? <ServiceCatalogPage catalog={serviceCatalog} projects={unifiedCommunities} reviewSummaries={serviceReviewSummaries} categoryEnabled={serviceCategorySettings.enabled} categories={serviceCategories} onToggleCategories={(enabled) => setServiceCategorySettings({ enabled, updatedAt: new Date().toLocaleString("zh-CN", { hour12: false, timeZone: "Asia/Shanghai" }).replaceAll("/", "-") })} onCreateCategory={() => setDrawer({ kind: "serviceCategory" })} onEditCategory={(record) => setDrawer({ kind: "serviceCategory", record })} onToggleCategory={toggleServiceCategory} onDeleteCategory={deleteServiceCategory} onCreate={() => setDrawer({ kind: "serviceCatalog" })} onView={(record) => setDrawer({ kind: "serviceCatalogDetail", record })} onEdit={(record) => setDrawer({ kind: "serviceCatalog", record })} onToggleService={toggleServiceCatalogItem}/>
              : safeActive === "projects"
                ? <ProjectPage projects={projects} members={communityMembers} roles={roles} onSave={saveProject} onToggle={toggleProject} onSaveMember={saveCommunityMember} onToggleMember={toggleCommunityMember}/>
                : safeActive === "userManagement"
                  ? platformMode === "platform"
                    ? <PlatformUserManagementPage roles={roles} users={communityMembers} onSave={saveCommunityMember} onToggle={toggleCommunityMember} onChangeStatus={toggleCommunityMember} onAudit={addAdminAuditLog}/>
                    : <UserManagementPage currentProject={currentProject} projects={projects} roles={roles} users={communityMembers} onSave={saveCommunityMember} onToggle={toggleCommunityMember} onChangeStatus={toggleCommunityMember} onAudit={addAdminAuditLog}/>
                  : safeActive === "roleManagement"
                    ? platformMode === "platform"
                      ? <PlatformRoleManagementPage roles={roles} users={communityMembers} onSave={saveRole} onDelete={deleteRole} onAudit={addAdminAuditLog}/>
                      : <RoleManagementPage currentProject={currentProject} projects={projects} roles={roles} users={communityMembers} onSave={saveRole} onDelete={deleteRole} onAudit={addAdminAuditLog}/>
                : safeActive === "platformTabletDevices"
                  ? <PlatformTabletDevicesPage scope="platform" detailScenario={tabletDetailScenario} devices={tabletDevices} elderlyRecords={elderlyRecords} projects={projects} onOpenOta={() => setActive("tabletOta")} onCreate={savePlatformTabletDevice}/>
                  : safeActive === "deviceAlertPolicies" && platformMode === "platform"
                    ? <DeviceAlertPoliciesPage communities={projects.filter((project) => project.status === "启用")} communityId={policyProject?.id || ""} policies={buildDeviceAlertPolicyRows({ inactivityRule: policyInactivityRule, offlineRule: policyOfflineRule })} appliedDeviceCount={policyAppliedDeviceCount} canEdit={Boolean(currentPlatformRole?.isAdmin || currentPlatformRole?.permissionMatrix?.deviceAlertPolicies?.includes("edit"))} onCommunityChange={setPolicyProjectId} onEdit={(policy) => setGlobalRuleOpen(policy.eventId)}/>
                  : safeActive === "tabletDevices"
                    ? <PlatformTabletDevicesPage key={`${safeActive}-${currentProjectId}`} scope="community" detailScenario={tabletDetailScenario} devices={scopedTabletDevices} elderlyRecords={scopedElderlyRecords} projects={currentProject ? [currentProject] : []} onManageTablet={hasCommunityPermission("devices", "bind") ? setTabletTarget : undefined}/>
                  : safeActive === "tabletOta"
                    ? <TabletOtaPage projects={projects} devices={tabletDevices.map((device) => ({ ...device, projectName: projects.find((project) => project.id === device.projectId)?.name || "未归属项目", elderlyName: elderlyRecords.find((record) => record.id === device.boundElderlyId)?.name || "" }))} resetSignal={acceptanceResetSignal} onApplyUpgrade={applyTabletOtaUpgrade}/>
                  : safeActive === "familyAppUpdates" && platformMode === "platform" && currentPlatformRole?.isAdmin
                    ? <FamilyAppUpdatesPage seedAcceptance={acceptanceParams.has("acceptance")}/>
                  : safeActive === "careScripts"
                      ? <CareScriptManagementPage scripts={careScripts} onEdit={(condition, record) => setDrawer({ kind: "careScript", condition, availableConditions: [], record })} onToggle={toggleCareScript}/>
                    : safeActive === "reminderPolicies"
                      ? <ReminderPoliciesPage policies={reminderPolicies}/>
                    : safeActive === "leisureEntertainment"
                      ? <LeisureEntertainmentPage entries={leisureEntertainmentEntries} onChange={setLeisureEntertainmentEntries} scenario={leisureEntertainmentScenario} resetSignal={acceptanceResetSignal} onDirtyChange={setLeisureEntertainmentDirty}/>
                    : safeActive === "logs"
                      ? <OperationLogPage records={operationLogs}/>
                    : <ManagementPage page={safeActive} onCreate={() => setDrawer({ kind: "generic" })}/>}
        </main>
      </div>
      {elderlyDetailRecord && <ElderlyDetailDrawer key={`${elderlyDetailRecord.id}-${elderlyDetailInitialTab}`} initialTab={elderlyDetailInitialTab} readOnly={platformMode === "platform"} canEdit={platformMode !== "platform" || Boolean(currentPlatformRole?.isAdmin || currentPlatformRole?.permissionMatrix?.platformElderly?.includes("edit"))} canBind={platformMode !== "platform" || Boolean(currentPlatformRole?.isAdmin || currentPlatformRole?.permissionMatrix?.platformElderly?.includes("bind"))} record={elderlyDetailRecord} tablet={tabletDevices.find((device) => device.boundElderlyId === elderlyDetailRecord.id && (!elderlyDetailRecord.projectId || device.projectId === elderlyDetailRecord.projectId))} sensors={sensorDevices} reminders={reminderRecords.filter((reminder) => reminder.elderlyId === elderlyDetailRecord.id)} familyRelations={familyRelations.filter((item) => item.elderlyId === elderlyDetailRecord.id)} onUnlinkRelation={unlinkFamilyRelation} inactivityRule={{ ...currentInactivityRule, ...(inactivityRules[elderlyDetailRecord.id] || defaultInactivityState), enabled: currentInactivityRule.enabled, thresholdHours: currentInactivityRule.thresholdHours, startTime: currentInactivityRule.startTime, endTime: currentInactivityRule.endTime }} onClose={() => { setElderlyDetailId(null); setElderlyDetailInitialTab("profile"); }} onEdit={() => { setElderlyDetailId(null); setElderlyDetailInitialTab("profile"); setDrawer({ kind: "elderly", mode: "edit", record: elderlyDetailRecord }); }} onCreateReminder={() => setDrawer({ kind: "reminder", elderlyId: elderlyDetailRecord.id })} onEditReminder={(record) => setDrawer({ kind: "reminder", elderlyId: elderlyDetailRecord.id, record })} onDeleteReminder={deleteReminder} onManageSpaces={() => setSpaceTarget(elderlyDetailRecord)} onAddSensor={() => setDeviceDrawer({ kind: "sensorCreate", elderlyId: elderlyDetailRecord.id })} onViewSensor={(sensor) => setDeviceDrawer({ kind: "sensorView", sensor })} onManageTablet={() => setTabletTarget(elderlyDetailRecord)}/>}
      {relativeDetailRecord && <RelativeDetailDrawer account={relativeDetailRecord} elderlyRecords={elderlyRecords} weatherLocation={weatherMockApi.getLocation(weatherLocations, "亲属", relativeDetailRecord.id)} onClose={() => setRelativeDetailId(null)} onOpenElderly={(record) => { setActive(platformMode === "platform" ? "platformElderly" : "elderly"); setRelativeDetailId(null); setElderlyDetailId(record.id); window.scrollTo({ top: 0, behavior: "auto" }); }}/>}
      {drawer?.kind === "elderly" && <ElderlyDrawer key={`${drawer.mode}-${drawer.record?.id || "new"}`} mode={drawer.mode} record={drawer.record} projects={platformMode === "platform" ? projects : currentProject ? [currentProject] : []} tablet={(platformMode === "platform" ? tabletDevices : scopedTabletDevices).find((device) => device.boundElderlyId === drawer.record?.id && (!drawer.record?.projectId || device.projectId === drawer.record.projectId))} onManageTablet={() => setTabletTarget(drawer.record)} onClose={() => setDrawer(null)} onSave={saveElderlyRecord}/>}
      {drawer?.kind === "overviewReminderPicker" && <ElderlyPickerModal records={scopedElderlyRecords} value="" onClose={() => setDrawer(null)} onConfirm={(elderlyId) => setDrawer({ kind: "reminder", elderlyId, source: "overview" })}/>}
      {drawer?.kind === "reminder" && <ReminderDrawer key={drawer.record?.id || `new-reminder-${drawer.elderlyId}`} record={drawer.record} elderlyRecords={scopedElderlyRecords} initialElderlyId={drawer.elderlyId} lockElderly onClose={() => setDrawer(null)} onSave={saveReminder}/>}
      {drawer?.kind === "emergencyHelp" && (() => {
        const event = emergencyHelpEvents.find((item) => item.id === drawer.eventId);
        if (!event) return null;
        return <EmergencyHelpDrawer event={event} elderly={scopedElderlyRecords.find((item) => item.id === event.elderlyId)} onClose={() => setDrawer(null)} onRetry={retryEmergencyNotification} onSaveProcessing={saveEmergencyProcessing} onComplete={completeEmergencyEvent}/>;
      })()}
      {drawer?.kind === "familyAlbumBatch" && (() => {
        const batch = familyAlbumBatches.find((item) => item.id === drawer.batchId);
        if (!batch) return null;
        return <FamilyAlbumBatchDetailDrawer batch={batch} elderly={scopedElderlyRecords.find((item) => item.id === batch.elderlyId)} uploader={scopedRelativeAccounts.find((item) => item.id === batch.uploaderId)} onClose={() => setDrawer(null)}/>;
      })()}
      {drawer?.kind === "recommendation" && <RecommendationStrategyDrawer key={drawer.record?.id || `new-recommendation-${drawer.presetDate || "default"}`} record={drawer.record} presetDate={drawer.presetDate} safetyNews={scopedSafetyNews} activities={scopedCommunityActivities} entertainmentEntries={leisureEntertainmentEntries.filter((item) => item.enabled)} currentProject={currentProject} onClose={() => setDrawer(null)} onSave={saveRecommendationStrategy}/>}
      {drawer?.kind === "activity" && <CommunityActivityDrawer key={`${drawer.mode}-${drawer.record?.id || "new-activity"}`} mode={drawer.mode} activityCategories={scopedActivityCategories} currentProject={currentProject} record={drawer.record} onClose={() => setDrawer(null)} onSave={saveCommunityActivity} onAddActivityCategory={addCommunityActivityCategory} onSetLiveMockState={setCommunityActivityLiveMockState}/>}
      {drawer?.kind === "activityRegistrations" && <ActivityRegistrationsDrawer activity={drawer.record} registrations={scopedRegistrations} elderlyRecords={scopedElderlyRecords} onClose={() => setDrawer(null)}/>}
      {drawer?.kind === "communityStaff" && <CommunityStaffDrawer key={drawer.record?.id || `new-community-staff-${currentProjectId}`} record={drawer.record} currentProject={currentProject} nextDisplayOrder={Math.max(0, ...scopedCommunityStaff.map((item) => Number(item.displayOrder) || 0)) + 1} onClose={() => setDrawer(null)} onSave={saveCommunityStaff}/>}
      {drawer?.kind === "safety" && <SafetyNewsDrawer key={`${drawer.mode}-${drawer.record?.id || `new-${drawer.contentType || "community-content"}`}`} mode={drawer.mode} record={drawer.record} contentType={drawer.contentType} currentProject={currentProject} onClose={() => setDrawer(null)} onSave={saveSafetyNews}/>}
      {drawer?.kind === "communityTopicCreate" && <CommunityTopicCreateDrawer currentProject={currentProject} contentRecords={scopedSafetyNews} onClose={() => setDrawer(null)} onSave={createCommunityTopic}/>}
      {drawer?.kind === "communityTopicDetail" && (() => {
        const topic = communityTopics.find((item) => item.id === drawer.topicId);
        if (!topic) return null;
        return <CommunityTopicDetailDrawer topic={topic} comments={scopedTopicComments.filter((comment) => comment.topicId === topic.id)} contentRecords={scopedSafetyNews} currentUser={currentCommunityMember} onClose={() => setDrawer(null)} onAddComment={addCommunityTopicComment} onCloseTopic={closeCommunityTopic} onViewReference={(record) => setDrawer({ kind: "safety", mode: "view", record, contentType: record.type })}/>;
      })()}
      {drawer?.kind === "serviceAssistanceRecord" && <ServiceAssistanceRecordDrawer record={drawer.record} elderly={(platformMode === "platform" ? elderlyRecords : scopedElderlyRecords).find((record) => record.id === drawer.record.elder?.id)} onClose={() => setDrawer(null)}/>}
      {drawer?.kind === "serviceCategory" && <ServiceCategoryModal key={drawer.record?.id || "new-service-category"} record={drawer.record} categories={serviceCategories} onClose={() => setDrawer(null)} onSave={saveServiceCategory}/>}
      {drawer?.kind === "serviceCatalog" && <ServiceCatalogDrawer key={drawer.record?.id || "new-service"} record={drawer.record} projects={unifiedCommunities} categoryEnabled={serviceCategorySettings.enabled} categories={serviceCategories} onClose={() => setDrawer(null)} onSave={saveServiceCatalogItem}/>}
      {drawer?.kind === "serviceCatalogDetail" && <ServiceCatalogDetailDrawer record={drawer.record} projects={unifiedCommunities} reviewSummary={serviceReviewSummaries[drawer.record.id]} onClose={() => setDrawer(null)} onEdit={() => setDrawer({ kind: "serviceCatalog", record: drawer.record })}/>}
      {drawer?.kind === "relativeWeather" && <RelativeWeatherLocationDrawer key={drawer.account.id} account={drawer.account} location={weatherMockApi.getLocation(weatherLocations, "亲属", drawer.account.id)} onClose={() => setDrawer(null)} onSave={(selection) => saveRelativeWeatherLocation(drawer.account, selection)}/>}
      {drawer?.kind === "careScript" && <CareScriptDrawer key={drawer.record?.id || drawer.condition?.code || "new-care-script"} condition={drawer.condition} availableConditions={drawer.availableConditions} record={drawer.record} onClose={() => setDrawer(null)} onSave={saveCareScript}/>}
      {drawer?.kind === "generic" && <CreateDrawer page={active} onClose={() => setDrawer(null)}/>}
      {deviceDrawer?.kind === "sensorCreate" && <SensorInstallDrawer sensors={scopedSensorDevices} elderlyRecords={scopedElderlyRecords} initialElderlyId={deviceDrawer.elderlyId} onClose={() => setDeviceDrawer(null)} onSave={saveSensorDevice}/>}
      {deviceDrawer?.kind === "sensorView" && <SensorDetailDrawer sensor={deviceDrawer.sensor} elderlyRecords={platformMode === "platform" ? elderlyRecords : scopedElderlyRecords} canManage={platformMode !== "platform"} onClose={() => setDeviceDrawer(null)} onMove={moveSensorRoom} onUnbind={unbindSensor}/>}
      {spaceTarget && <SpaceManagementDrawer record={spaceTarget} onClose={() => setSpaceTarget(null)} onSave={saveElderlySpaces}/>}
      {tabletTarget && <TabletBindingModal record={tabletTarget} devices={tabletDevices.filter((device) => device.projectId === tabletTarget.projectId)} onClose={() => setTabletTarget(null)} onUnbind={unbindTablet}/>}
      {globalRuleOpen === "inactivity" && <InactivityRuleDrawer rule={policyInactivityRule} communityName={policyProject?.name || "当前社区"} onClose={() => setGlobalRuleOpen(false)} onSave={(rule) => { setCommunityInactivityRules((rules) => ({ ...rules, [policyProject.id]: rule })); setGlobalRuleOpen(false); }}/>}
      {globalRuleOpen === "offline" && <OfflineRuleDrawer rule={policyOfflineRule} communityName={policyProject?.name || "当前社区"} onClose={() => setGlobalRuleOpen(false)} onSave={(rule) => { setCommunityOfflineRules((rules) => ({ ...rules, [policyProject.id]: rule })); setGlobalRuleOpen(false); }}/>}
      {pendingProjectId && <div className="modal-layer"><button className="modal-backdrop" aria-label="取消切换社区" onClick={() => setPendingProjectId("")}/><section className="confirm-dialog" role="dialog" aria-modal="true" aria-label="切换社区确认"><span className="confirm-icon warning"><Building2 size={20}/></span><h3>切换到“{projects.find((project) => project.id === pendingProjectId)?.name}”？</h3><p>当前打开的编辑内容尚未保存。切换社区后将关闭当前弹窗，并按新社区的数据权限重新加载页面。</p><div><button className="secondary-button" onClick={() => setPendingProjectId("")}>继续当前操作</button><button className="primary-button" onClick={() => applyCommunitySwitch(pendingProjectId)}>确认切换</button></div></section></div>}
      {pendingNavigation && <div className="modal-layer"><button className="modal-backdrop" aria-label="继续编辑" onClick={() => setPendingNavigation(null)}/><section className="confirm-dialog" role="dialog" aria-modal="true" aria-label="离开休闲娱乐配置"><span className="confirm-icon warning"><AlertTriangle size={20}/></span><h3>离开当前页面？</h3><p>当前休闲娱乐配置尚未保存。离开后，本次修改将不会保留。</p><div><button className="secondary-button" onClick={() => setPendingNavigation(null)}>继续编辑</button><button className="danger-button" onClick={confirmPendingNavigation}>放弃修改并离开</button></div></section></div>}
      {overviewToast && <AdminToast message={overviewToast} onClose={() => setOverviewToast("")}/>}
      {communityTopicToast && <AdminToast message={communityTopicToast} onClose={() => setCommunityTopicToast("")}/>}
      {acceptanceMode && !componentCenterMode && <AcceptanceWorkbench activeModuleId={active} overviewScenario={overviewScenario} platformOverviewScenario={platformOverviewScenario} recommendationScenario={recommendationScenario} serviceRecordScenario={serviceRecordScenario} elderlyScenario={elderlyScenario} communityActivityScenario={communityActivityScenario} communityContentScenario={communityContentScenario} communityTopicScenario={communityTopicScenario} tabletDetailScenario={tabletDetailScenario} leisureEntertainmentScenario={leisureEntertainmentScenario} overlayOpen={hasOpenEditor} onModuleChange={navigateFromAcceptance} onOverviewScenarioChange={(scenario) => { setOverviewScenario(scenario); setActive("overview"); setDrawer(null); setDeviceDrawer(null); setTabletTarget(null); setAcceptanceResetSignal((value) => value + 1); }} onPlatformOverviewScenarioChange={(scenario) => { setPlatformOverviewScenario(scenario); setPlatformMode("platform"); setActive("platformOverview"); closeOpenEditors(); setAcceptanceResetSignal((value) => value + 1); }} onRecommendationScenarioChange={(scenario) => { setRecommendationScenario(scenario); setActive("recommendations"); setDrawer(null); setDeviceDrawer(null); setTabletTarget(null); setAcceptanceResetSignal((value) => value + 1); }} onServiceRecordScenarioChange={(scenario) => { const record = serviceRecordAcceptanceFixtures[scenario]; setServiceRecordScenario(scenario); setPlatformMode("community"); setCurrentProjectId("PRJ-001"); setActive("services"); closeOpenEditors(); if (record) setDrawer({ kind: "serviceAssistanceRecord", record: { ...normalizeServiceAssistanceRecord(record), community: projects.find((project) => project.id === record.projectId) } }); }} onElderlyScenarioChange={applyElderlyScenario} onCommunityActivityScenarioChange={(scenario) => { setCommunityActivityScenario(scenario); setPlatformMode("community"); setActive("activities"); closeOpenEditors(); }} onCommunityContentScenarioChange={(scenario) => { const contentType = communityContentTypeByMenu[active]; const target = scopedSafetyNews.find((item) => item.type === contentType); setCommunityContentScenario(scenario); setPlatformMode("community"); setDeviceDrawer(null); setTabletTarget(null); setDrawer(scenario === "createRecommendation" ? { kind: "safety", mode: "edit", contentType } : scenario === "editNoRecommendation" && target ? { kind: "safety", mode: "edit", record: target, contentType } : scenario === "detailNoRecommendation" && target ? { kind: "safety", mode: "view", record: target, contentType } : null); }} onCommunityTopicScenarioChange={(scenario) => { setCommunityTopicScenario(scenario); setPlatformMode("community"); setActive("communityTopics"); setDeviceDrawer(null); setTabletTarget(null); setDrawer(["createSuccess", "createFailure", "createValidation"].includes(scenario) ? { kind: "communityTopicCreate" } : null); }} onTabletDetailScenarioChange={(scenario) => { setTabletDetailScenario(scenario); setDeviceDrawer(null); setTabletTarget(null); }} onLeisureEntertainmentScenarioChange={(scenario) => { setLeisureEntertainmentScenario(scenario); setLeisureEntertainmentDirty(false); setPlatformMode("platform"); setActive("leisureEntertainment"); closeOpenEditors(); setAcceptanceResetSignal((value) => value + 1); }} onReset={resetAcceptance}/>}
      {componentCenterMode && <ComponentCenter/>}
    </div>
  );
}
