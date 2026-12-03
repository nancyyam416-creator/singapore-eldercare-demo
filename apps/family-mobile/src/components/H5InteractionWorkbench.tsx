import { resetServiceDemoBaseline, selectServicePreview } from './H5BookingConfirmation';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AcceptanceShell } from './AcceptanceShell';
import { U2G_PORTAL_URL } from '../config/navigation';
import { AssistanceScenario } from '../data/onlineAssistance';
import {
  Cpu,
  X
} from 'lucide-react';
import {
  ElderProfileDataScenario,
  ElderProfileDeviceScenario,
  ElderStatusCardScenario,
  HomeCareScenario,
  HomeActivityScenario,
  FamilyReceiptScenario,
  FamilyMessageScenario,
  FamilyCallScenario,
  FamilyPhotoScenario,
  FamilyReceiptFilter,
  CareFeedScenario,
  ReassuranceScoreScenario,
  ElderBindingScenario,
  ReminderScenario,
  ChildLoginScenario,
  StoreCategoryScenario
} from '../types';

type ElderAcceptanceTarget = 'card' | 'profile';
type FamilyPhotoAcceptanceTarget = 'list' | 'publish';
type AcceptancePage = 'login' | 'home' | 'messages' | 'photos' | 'care' | 'profile';
type AcceptanceModule = 'my_city' | 'service_records' | 'login' | 'elder' | 'score' | 'medication' | 'activity' | 'family_receipts' | 'today_feed' | 'family_messages' | 'family_calls' | 'family_photos' | 'family_notifications' | 'reminders' | 'service_store' | 'elder_binding' | 'assistance_home';
type ScoreScenarioCategory = 'space' | 'schedule' | 'interaction' | 'overall';

interface H5InteractionWorkbenchProps {
  assistanceScenario: AssistanceScenario;
  onAssistanceScenarioChange: (scenario: AssistanceScenario) => void;
  activePreviewPage: AcceptancePage;
  activePreviewFamilyModule: 'family_messages' | 'family_photos' | 'family_notifications' | 'reminders' | 'elder_binding';
  homeCareScenario: HomeCareScenario;
  homeActivityScenario: HomeActivityScenario;
  familyReceiptScenario: FamilyReceiptScenario;
  familyMessageScenario: FamilyMessageScenario;
  familyCallScenario: FamilyCallScenario;
  familyPhotoScenario: FamilyPhotoScenario;
  careFeedScenario: CareFeedScenario;
  elderStatusCardScenario: ElderStatusCardScenario;
  reassuranceScoreScenario: ReassuranceScoreScenario;
  elderProfileDataScenario: ElderProfileDataScenario;
  elderProfileDeviceScenario: ElderProfileDeviceScenario;
  elderBindingScenario: ElderBindingScenario;
  reminderScenario: ReminderScenario;
  loginScenario: ChildLoginScenario;
  storeCategoryScenario: StoreCategoryScenario;
  elderProfileRadarExpanded: boolean;
  showSimulator: boolean;
  onHomeCareScenarioChange: (scenario: HomeCareScenario) => void;
  onHomeActivityScenarioChange: (scenario: HomeActivityScenario) => void;
  onFamilyReceiptScenarioChange: (scenario: FamilyReceiptScenario) => void;
  onFamilyMessageScenarioChange: (scenario: FamilyMessageScenario) => void;
  onFamilyCallScenarioChange: (scenario: FamilyCallScenario) => void;
  onFamilyPhotoScenarioChange: (scenario: FamilyPhotoScenario) => void;
  onOpenFamilyMessages: () => void;
  onOpenFamilyCall: () => void;
  onOpenFamilyPhotos: () => void;
  onOpenFamilyNotifications: () => void;
  onOpenHome: () => void;
  onOpenElderBinding: () => void;
  onCareFeedScenarioChange: (scenario: CareFeedScenario) => void;
  onElderStatusCardScenarioChange: (scenario: ElderStatusCardScenario) => void;
  onReassuranceScoreScenarioChange: (scenario: ReassuranceScoreScenario) => void;
  onElderProfileDataScenarioChange: (scenario: ElderProfileDataScenario) => void;
  onElderProfileDeviceScenarioChange: (scenario: ElderProfileDeviceScenario) => void;
  onElderBindingScenarioChange: (scenario: ElderBindingScenario) => void;
  onReminderScenarioChange: (scenario: ReminderScenario) => void;
  onLoginScenarioChange: (scenario: ChildLoginScenario) => void;
  onStoreCategoryScenarioChange: (scenario: StoreCategoryScenario) => void;
  onOpenLogin: () => void;
  onElderProfileRadarExpandedChange: (expanded: boolean) => void;
  onOpenElderProfile: () => void;
  onCloseElderProfile: () => void;
  onOpenScoreDetails: () => void;
  onCloseScoreDetails: () => void;
  onOpenFamilyReceipts: (filter: FamilyReceiptFilter) => void;
  onCloseFamilyReceipts: () => void;
  onCompleteFamilyVoice: () => void;
  onOpenMedicationDetails: () => void;
  onOpenReminders: () => void;
  onOpenStore: () => void;
  onReset: () => void;
  onToggleSimulator: () => void;
}

const elderScenarios: Array<{ value: ElderStatusCardScenario; label: string; description: string }> = [
  { value: 'normal', label: '正常', description: '设备在线，存在最后位置' },
  { value: 'device_offline', label: '设备离线', description: '提示离线并保留最后位置' },
  { value: 'location_empty', label: '无居家位置', description: '没有可展示的居家位置记录' },
  { value: 'phone_location_last', label: '手机 · 上次位置', description: '点击老人卡片查看位置，保留旧上报时间' },
  { value: 'phone_location_unshared', label: '手机 · 未共享', description: '点击查看位置，展示老人尚未开启共享' },
  { value: 'phone_location_empty', label: '手机 · 无记录', description: '点击查看位置，展示等待首次上报' }
];

const homeActivityScenarios: Array<{ value: HomeActivityScenario; label: string; description: string; status: string }> = [
  { value: 'normal', label: '正常记录', description: '设备正常，今日已有房间活动记录', status: '正常' },
  { value: 'partial_offline', label: '部分设备离线', description: '1个房间设备离线，记录可能不完整', status: '需留意' },
  { value: 'all_offline', label: '全部设备离线', description: '保留离线前最后一段可信记录', status: '设备离线' },
  { value: 'no_devices', label: '未配置设备', description: '尚未绑定用于居家活动的房间设备', status: '未配置' },
  { value: 'loading', label: '记录加载中', description: '正在读取今日房间活动记录', status: '加载中' },
  { value: 'data_error', label: '记录读取失败', description: '活动记录暂时无法读取', status: '加载失败' },
  { value: 'no_activity', label: '今日暂无记录', description: '设备正常，但今天尚未检测到活动', status: '暂无记录' },
  { value: 'insufficient_history', label: '趋势数据不足', description: '近7天有效记录少于5天', status: '数据不足' },
  { value: 'single_room_day2', label: '连续单房间48小时', description: '连续48小时没有形成其他房间记录', status: '需留意' },
  { value: 'single_room_day3', label: '连续单房间72小时+', description: '已连续4天没有形成其他房间记录', status: '异常预警' }
];

const medicationScenarios: Array<{ value: HomeCareScenario; label: string; description: string; status: string }> = [
  { value: 'medication_on_track', label: '按计划服用', description: '已服节点使用绿色，下一次待服在底部信息区展示', status: '正常' },
  { value: 'normal', label: '全天用药时间轴', description: '已服、超时未服和待服节点集中展示，异常行动区优先', status: '4 次计划' },
  { value: 'medication_overdue', label: '超时未服用', description: '红色节点标出未服时间，行动区可进入电话确认', status: '需确认' },
  { value: 'medication_expired', label: '已过期未服用', description: '当天确认时段结束后保留未服记录和完整明细', status: '已过期' }
];

const familyMessageScenarios: Array<{ value: FamilyMessageScenario; label: string; description: string; status: string }> = [
  { value: 'normal', label: '双向留言', description: '老人文字、语音与子女留言同时展示', status: '正常' },
  { value: 'multi_elder', label: '多老人会话', description: '先展示会话列表，再进入一对一会话', status: '可切换' },
  { value: 'empty', label: '空会话', description: '已绑定老人，但还没有留言记录', status: '暂无留言' },
  { value: 'send_failed', label: '发送失败', description: '保留原文或语音，可点击重新发送', status: '可重试' },
  { value: 'voice_error', label: '语音播放失败', description: '播放失败时保留留言并提供重试', status: '播放失败' },
  { value: 'relationship_invalid', label: '家庭关系失效', description: '可查看历史，不可再发送留言或发起通话', status: '已失效' }
];

const familyCallScenarios: Array<{ value: FamilyCallScenario; label: string; description: string; status: string }> = [
  { value: 'outgoing_voice', label: '呼出语音通话', description: '从老人会话发起语音通话，可取消或接通。', status: '呼叫中' },
  { value: 'outgoing_video', label: '呼出视频通话', description: '从老人会话发起视频通话，可取消或接通。', status: '呼叫中' },
  { value: 'incoming_voice', label: '收到语音来电', description: '独立来电界面展示老人信息，可接听或拒绝。', status: '来电' },
  { value: 'incoming_video', label: '收到视频来电', description: '独立来电界面展示老人信息，可接听或拒绝。', status: '来电' },
  { value: 'connected_voice', label: '语音通话中', description: '支持挂断、静音和免提。', status: '通话中' },
  { value: 'connected_video', label: '视频通话中', description: '支持挂断、静音、免提和摄像头开关。', status: '通话中' },
  { value: 'unanswered', label: '呼出无人接听', description: '呼出满 60 秒无人接听后结束，并返回老人会话。', status: '已结束' }
];

const familyReceiptScenarios: Array<{ value: FamilyReceiptScenario; label: string; description: string; status: string }> = [
  { value: 'multiple', label: '留言与影像反馈', description: '首页同时展示最新语音及照片、视频反馈摘要', status: '2类互动' },
  { value: 'cross_day_unread', label: '跨日未查看', description: '未查看记录优先展示，不限制只看今天', status: '待查看' },
  { value: 'all_viewed', label: '全部已查看', description: '保留互动记录，并按发生时间倒序展示', status: '已查看' },
  { value: 'message_only', label: '仅有家庭留言', description: '首页只展示老人发来的语音留言摘要', status: '1类互动' },
  { value: 'photo_like_only', label: '仅有影像反馈', description: '首页只展示老人查看或喜欢照片、视频的反馈', status: '1类互动' },
  { value: 'no_interaction', label: '暂无互动', description: '今天及历史均无可展示的互动记录', status: '空状态' },
  { value: 'loading', label: '互动加载中', description: '正在读取留言和家庭相册反馈记录', status: '加载中' },
  { value: 'data_error', label: '互动读取失败', description: '记录暂时不可用，可稍后重新加载', status: '读取失败' }
];

const familyPhotoListScenarios: Array<{ value: FamilyPhotoScenario; label: string; description: string; status: string }> = [
  { value: 'list_default', label: '家庭相册列表', description: '照片与视频按日期倒序展开，点击单项进入全屏相册预览。', status: '正常' },
  { value: 'list_empty', label: '影像列表为空', description: '没有发布记录时展示空页面和发布入口。', status: '空状态' },
  { value: 'list_offline_cached', label: '无网络 · 有缓存', description: '保留上次加载的影像，并提示反馈状态可能不是最新。', status: '离线可查看' },
  { value: 'list_offline_empty', label: '无网络 · 无缓存', description: '展示网络异常页面和重新加载操作。', status: '加载失败' }
];

const familyPhotoPublishScenarios: Array<{ value: FamilyPhotoScenario; label: string; description: string; status: string }> = [
  { value: 'compose_mixed', label: '编辑并选择老人', description: '在同一弹窗中选择有效老人、查看失效关系，并编辑照片或视频。', status: '编辑中' },
  { value: 'no_recipient', label: '未选择老人', description: '保留编辑内容，发布按钮不可用并提示至少选一位。', status: '不可发布' },
  { value: 'recipients_all_success', label: '发布成功', description: '同一内容发给已选老人，并逐位展示送达结果。', status: '成功' },
  { value: 'recipients_partial_success', label: '部分老人发送失败', description: '保留成功结果，仅对失败且可重试的老人再次发送。', status: '可重试' },
  { value: 'recipients_all_failed', label: '全部发送失败', description: '保留影像和收件人，区分网络失败与关系失效。', status: '失败' },
  { value: 'independent_feedback', label: '老人反馈不同', description: '分别展示老人已喜欢、已查看等独立反馈。', status: '独立反馈' },
  { value: 'compose_max', label: '已选满9项', description: '展示数量上限提示，可删除后继续添加。', status: '达到上限' },
  { value: 'publishing', label: '影像上传中', description: '全部待上传项进入上传中，发布按钮不可重复点击。', status: '上传中' },
  { value: 'partial_retry', label: '单个视频失败', description: '成功内容保留，只重试失败的视频。', status: '部分失败' },
  { value: 'publish_failed', label: '整批发布失败', description: '保留全部影像、分类和附言，可重新发布。', status: '发布失败' },
  { value: 'camera_denied', label: '相机权限拒绝', description: '说明开启权限，并保留“从手机选择”作为替代。', status: '权限异常' },
  { value: 'video_preview_failed', label: '视频预览失败', description: '保留文件并支持删除后重新选择。', status: '预览失败' }
];

const elderBindingScenarios: Array<{ value: ElderBindingScenario; label: string; description: string; status: string }> = [
  { value: 'records_multiple', label: '多条家人绑定申请', description: '从我的家人绑定申请入口查看绑定申请及状态，点击进入详情。', status: '3条记录' },
  { value: 'bound', label: '已绑定老人', description: '展示已绑定老人列表、当前老人及新增绑定入口。', status: '正常' },
  { value: 'no_elder', label: '登录后暂无老人', description: '登录成功后直接进入绑定老人引导。', status: '首次绑定' },
  { value: 'mock_success', label: '手机号申请', description: '预填王*国手机号，提交后需老人确认才生效。', status: '待提交' },
  { value: 'phone_error', label: '手机号格式错误', description: '预填123，查找时提示格式错误，保留输入。', status: '待修正' },
  { value: 'not_registered', label: '老人未注册', description: '预填未注册手机号，查找时提示先注册老人手机端。', status: '未注册' },
  { value: 'pending', label: '待老人确认', description: '已有一条待确认申请，子女可撤回。', status: '待确认' },
  { value: 'accepted_mobile', label: '老人手机已同意', description: '展示申请由老人手机端同意后的绑定成功结果。', status: '已同意' },
  { value: 'accepted_tablet', label: '老人平板已同意', description: '展示申请由老人平板端同意后的绑定成功结果。', status: '已同意' },
  { value: 'rejected', label: '老人已拒绝', description: '申请未建立关系，可重新核对信息并申请。', status: '已拒绝' },
  { value: 'withdrawn', label: '申请已撤回', description: '撤回后未建立关系，老人端不能继续处理。', status: '已撤回' },
  { value: 'expired', label: '申请已过期', description: '过期申请不能确认，可重新核对信息并申请。', status: '已过期' },
  { value: 'network_error', label: '查找网络失败', description: '查找时失败，不创建任何申请；可恢复网络。', status: '交互条件' },
  { value: 'submit_failed', label: '提交失败', description: '查找正常，提交时失败；保留表单，可恢复后重试。', status: '交互条件' },
  { value: 'already_bound', label: '已经绑定', description: '重复绑定同一老人时不创建新的家庭关系。', status: '重复关系' },
  { value: 'relationship_removed', label: '家庭关系已解除', description: '老人保留历史关系，重新申请并经老人确认后才恢复。', status: '已解除' }
];

const loginScenarios: Array<{ value: ChildLoginScenario; label: string; description: string; status: string }> = [
  { value: 'default', label: '首次打开', description: '已填入正确的手机号和验证码，可直接登录。', status: '可登录' },
  { value: 'code_sent', label: '验证码已发送', description: '手机号校验通过，展示验证码输入状态。', status: '已发送' },
  { value: 'invalid_phone', label: '手机号格式错误', description: '分别校验+65八位号码与+86十一位号码。', status: '格式错误' },
  { value: 'invalid_code', label: '验证码错误', description: '保留手机号并提示重新输入验证码。', status: '验证失败' },
  { value: 'code_expired', label: '验证码已过期', description: '提示重新获取验证码，不进入登录后页面。', status: '已过期' },
  { value: 'send_failed', label: '验证码发送失败', description: '保留手机号，允许再次点击获取验证码。', status: '可重试' },
  { value: 'network_error', label: '登录网络异常', description: '登录失败后保留输入内容，可稍后重试。', status: '网络异常' }
];

const reminderScenarios: Array<{ value: ReminderScenario; label: string; description: string; status: string }> = [
  { value: 'create', label: '新增提醒', description: '打开新增面板，可创建用药提醒或日常提醒。', status: '新增' },
  { value: 'edit', label: '编辑提醒', description: '打开现有提醒并修改名称、时间与重复规则。', status: '编辑' },
  { value: 'delete_confirm', label: '删除确认', description: '删除前明确影响范围并要求二次确认。', status: '待确认' },
  { value: 'delete_success', label: '删除成功', description: '提醒卡片从当前列表移除并展示成功反馈。', status: '已删除' },
  { value: 'delete_failed', label: '删除失败', description: '保留原提醒与确认弹窗，允许重新尝试。', status: '可重试' },
  { value: 'empty', label: '空列表', description: '当前老人还没有用药提醒或日常提醒。', status: '空状态' }
];

const storeScenarios: Array<{ value: StoreCategoryScenario; label: string; description: string; status: string }> = [
  { value: 'default', label: '当前社区 · 服务目录', description: '按当前老人社区动态展示可用服务与服务明细。', status: '正常' },
  { value: 'alternate_community', label: '女皇镇社区 · 服务目录', description: '预览女皇镇社区覆盖的服务。', status: '社区切换' },
  { value: 'category_disabled', label: '水利服务已停用', description: '隐藏水利维修和安装服务，保留其他服务和协助记录。', status: '已隐藏' },
  { value: 'empty', label: '大巴窑社区 · 暂无服务', description: '展示该社区无可用服务的空状态。', status: '空状态' },
  { value: 'load_error', label: '服务目录加载失败', description: '点击重新加载恢复当前社区目录，服务协助记录不受影响。', status: '可重试' }
];

const acceptanceModulesByPage: Record<AcceptancePage, Array<{ value: AcceptanceModule; label: string }>> = {
  login: [
    { value: 'login', label: '手机号验证码登录' }
  ],
  home: [
    { value: 'assistance_home', label: '在线协助摘要' },
    { value: 'elder', label: '老人信息' },
    { value: 'score', label: '安心评分' },
    { value: 'medication', label: '今日应服药物' },
    { value: 'activity', label: '居家活动' },
    { value: 'family_receipts', label: '亲情互动' },
    { value: 'today_feed', label: '今日动态' }
  ],
  messages: [
    { value: 'family_messages', label: '家庭留言' },
    { value: 'family_calls', label: '音视频通话' }
  ],
  photos: [
    { value: 'family_photos', label: '家庭相册' }
  ],
  care: [
    { value: 'service_store', label: '服务目录' },
    { value: 'service_records', label: '服务协助记录' }
  ],
  profile: [
    { value: 'my_city', label: '我的城市' },
    { value: 'family_notifications', label: '消息' },
    { value: 'reminders', label: '提醒事项' },
    { value: 'elder_binding', label: '老人绑定' }
  ]
};

const careFeedScenarios: Array<{ value: CareFeedScenario; label: string; description: string; status: string }> = [
  { value: 'normal', label: '当前老人实际动态', description: '读取有老人归属和事件时间的今日记录与计划，不补造旧记录。', status: '事实来源' },
  { value: 'seven_types', label: '七类动态样式示例', description: '隔离内存示例，仅验收七类排列与未来计划，不写入真实事件。', status: '隔离示例' },
  { value: 'medication_overdue', label: '用药超时', description: '隔离展示用药超时状态，不写入真实事件', status: '需关注' },
  { value: 'pending_only', label: '仅有待开始计划', description: '今天尚无已发生记录，仅展示后续计划', status: '待开始' },
  { value: 'no_records', label: '今日暂无动态', description: '服务正常，但今天没有记录或计划', status: '暂无动态' },
  { value: 'loading', label: '动态加载中', description: '正在读取今天的照护与互动记录', status: '加载中' },
  { value: 'data_error', label: '动态读取失败', description: '暂时无法取得动态记录，可稍后重试', status: '读取失败' }
];

const scoreCategoryOptions: Array<{ value: ScoreScenarioCategory; label: string }> = [
  { value: 'space', label: '空间作息' },
  { value: 'schedule', label: '日程完成' },
  { value: 'interaction', label: '亲情互动' },
  { value: 'overall', label: '整体与数据' }
];

const scoreScenarios: Array<{
  value: ReassuranceScoreScenario;
  category: ScoreScenarioCategory;
  label: string;
  description: string;
  result: string;
  impact: string;
  status: string;
}> = [
  { value: 'space_normal', category: 'space', label: '多房间正常活动', description: '今天在2个及以上房间形成记录', result: '空间 40/40', impact: '总分不受限', status: '记录正常' },
  { value: 'single_room', category: 'space', label: '单房间未满48小时', description: '仅在一个房间形成有效记录', result: '空间 30/40', impact: '总分90分', status: '记录正常' },
  { value: 'single_room_day2', category: 'space', label: '连续单房间48小时', description: '连续48小时未检测到第二个房间', result: '空间 15/40', impact: '风险扣5分 · 总分70', status: '需留意' },
  { value: 'single_room_day3', category: 'space', label: '连续单房间72小时+', description: '已连续4天未检测到第二个房间', result: '空间 0/40', impact: '风险扣10分 · 总分50', status: '异常预警' },
  { value: 'no_movement', category: 'space', label: '暂无移动记录', description: '雷达在线，今天尚无房间移动', result: '空间 30/40', impact: '总分90分', status: '记录正常' },
  { value: 'schedule_all_completed', category: 'schedule', label: '到期日程全部完成', description: '已经到时间的任务均有完成记录', result: '日程 40/40', impact: '总分100分', status: '记录正常' },
  { value: 'schedule_not_due', category: 'schedule', label: '日程均未到时间', description: '今天有任务，但目前均未到计划时间', result: '日程 40/40', impact: '暂不进入分母', status: '记录正常' },
  { value: 'no_tasks', category: 'schedule', label: '今日无待办', description: '今天没有配置需要完成的任务', result: '日程 40/40', impact: '不产生日程扣分', status: '记录正常' },
  { value: 'schedule_overdue', category: 'schedule', label: '日程延期中', description: '1项完成，1项超过时间仍未完成', result: '日程 20/40', impact: '总分80分', status: '需留意' },
  { value: 'schedule_late_completed', category: 'schedule', label: '日程延期完成', description: '超过计划时间后补充完成记录', result: '日程 40/40', impact: '保留延期说明', status: '记录正常' },
  { value: 'schedule_uncompleted', category: 'schedule', label: '日程明确未完成', description: '1项完成，1项已明确未完成', result: '日程 20/40', impact: '总分80分', status: '需留意' },
  { value: 'medication_unconfirmed_day2', category: 'schedule', label: '连续2个用药日未确认', description: '连续2个应服药日期均无有效确认', result: '日程 0/40', impact: '风险扣5分 · 总分55', status: '需留意' },
  { value: 'medication_unconfirmed_day3', category: 'schedule', label: '连续3个用药日未确认', description: '连续3个应服药日期均无有效确认', result: '日程 0/40', impact: '风险扣10分 · 总分50', status: '异常预警' },
  { value: 'medication_sync_gap', category: 'schedule', label: '用药记录暂不可用', description: '到期用药尚未形成可展示的有效记录', result: '日程 --/40', impact: '连续计数暂停', status: '数据未完整' },
  { value: 'interaction_message', category: 'interaction', label: '老人发来留言', description: '老人主动发送1条语音留言', result: '互动 20/20', impact: '总分100分', status: '有互动' },
  { value: 'interaction_love', category: 'interaction', label: '老人喜欢影像', description: '老人给家庭照片或视频点了1次喜欢', result: '互动 20/20', impact: '总分100分', status: '有互动' },
  { value: 'interaction_multiple', category: 'interaction', label: '发生多种互动', description: '今天既有留言，也有照片爱心', result: '互动 20/20', impact: '不重复加分', status: '有互动' },
  { value: 'no_interaction', category: 'interaction', label: '老人暂未互动', description: '互动服务正常，但没有老人端回执', result: '互动 10/20', impact: '总分90分', status: '暂无互动' },
  { value: 'normal', category: 'overall', label: '默认全部正常', description: '三个维度数据完整且无待确认事项', result: '40＋40＋20', impact: '总分100分', status: '记录正常' },
  { value: 'partial_data', category: 'overall', label: '部分数据未更新', description: '至少一个评分维度无法确认', result: '总分 --', impact: '暂停计算', status: '数据未完整' },
  { value: 'sensing', category: 'overall', label: '数据感知中', description: '三个维度均尚未形成可评估记录', result: '总分 --', impact: '等待形成记录', status: '数据感知中' },
  { value: 'device_offline', category: 'overall', label: '核心设备离线', description: '中控屏、雷达或必要网关离线', result: '总分 --', impact: '暂时无法评估', status: '设备离线' }
];

const profileDataScenarios: Array<{ value: ElderProfileDataScenario; label: string }> = [
  { value: 'normal', label: '正常加载' },
  { value: 'profile_loading', label: '档案加载中' },
  { value: 'profile_error', label: '档案加载失败' },
  { value: 'device_error', label: '设备状态失败' }
];

const profileDeviceScenarios: Array<{ value: ElderProfileDeviceScenario; label: string }> = [
  { value: 'all_online', label: '全部在线' },
  { value: 'screen_offline', label: '中控屏离线' },
  { value: 'radar_partial_offline', label: '1台雷达离线' },
  { value: 'radar_all_offline', label: '雷达全部离线' },
  { value: 'status_unknown', label: '状态未知' },
  { value: 'no_devices', label: '未绑定设备' }
];

const initialScoreSelection: Record<ScoreScenarioCategory, ReassuranceScoreScenario> = {
  space: 'space_normal',
  schedule: 'schedule_all_completed',
  interaction: 'interaction_message',
  overall: 'normal'
};

export const H5InteractionWorkbench: React.FC<H5InteractionWorkbenchProps> = ({
  activePreviewPage,
  activePreviewFamilyModule,
  homeCareScenario,
  homeActivityScenario,
  familyReceiptScenario,
  familyMessageScenario,
  familyCallScenario,
  familyPhotoScenario,
  careFeedScenario,
  elderStatusCardScenario,
  reassuranceScoreScenario,
  elderProfileDataScenario,
  elderProfileDeviceScenario,
  elderBindingScenario,
  reminderScenario,
  loginScenario,
  storeCategoryScenario,
  elderProfileRadarExpanded,
  showSimulator,
  onHomeCareScenarioChange,
  onHomeActivityScenarioChange,
  onFamilyReceiptScenarioChange,
  onFamilyMessageScenarioChange,
  onFamilyCallScenarioChange,
  onFamilyPhotoScenarioChange,
  onOpenFamilyMessages,
  onOpenFamilyCall,
  onOpenFamilyPhotos,
  onOpenFamilyNotifications,
  assistanceScenario,
  onAssistanceScenarioChange,
  onOpenHome,
  onOpenElderBinding,
  onCareFeedScenarioChange,
  onElderStatusCardScenarioChange,
  onReassuranceScoreScenarioChange,
  onElderProfileDataScenarioChange,
  onElderProfileDeviceScenarioChange,
  onElderBindingScenarioChange,
  onReminderScenarioChange,
  onLoginScenarioChange,
  onStoreCategoryScenarioChange,
  onOpenLogin,
  onElderProfileRadarExpandedChange,
  onOpenElderProfile,
  onCloseElderProfile,
  onOpenScoreDetails,
  onCloseScoreDetails,
  onOpenFamilyReceipts,
  onCloseFamilyReceipts,
  onCompleteFamilyVoice,
  onOpenMedicationDetails,
  onOpenReminders,
  onOpenStore,
  onReset,
  onToggleSimulator
}) => {
  const [elderTarget, setElderTarget] = useState<ElderAcceptanceTarget>('card');
  const [acceptancePage, setAcceptancePage] = useState<AcceptancePage>('home');
  const [acceptanceModule, setAcceptanceModule] = useState<AcceptanceModule>('score');
  const [familyPhotoTarget, setFamilyPhotoTarget] = useState<FamilyPhotoAcceptanceTarget>('list');
  const [scoreCategory, setScoreCategory] = useState<ScoreScenarioCategory>('overall');
  const [cityScenario, setCityScenario] = useState('actual');
  const openCity = (scenario: string) => { setCityScenario(scenario); window.dispatchEvent(new CustomEvent('h5-city-preview', { detail: scenario })); };
  const [servicePreview, setServicePreview] = useState<string | null>(null);
  const [previewFilter, setPreviewFilter] = useState({ group: '', status: '' });
  useEffect(() => {
    const update = (event: Event) => setPreviewFilter((event as CustomEvent).detail);
    window.addEventListener('service-preview-filter-change', update);
    return () => window.removeEventListener('service-preview-filter-change', update);
  }, []);
  const [canReturnFromCall, setCanReturnFromCall] = useState(false);
  useEffect(() => {
    const update = (event: Event) => setCanReturnFromCall(Boolean((event as CustomEvent).detail));
    window.addEventListener('service-preview-can-return', update);
    return () => window.removeEventListener('service-preview-can-return', update);
  }, []);
  const [awaitingAnswer, setAwaitingAnswer] = useState(false);
  useEffect(() => {
    const update = (event: Event) => setAwaitingAnswer(Boolean((event as CustomEvent).detail));
    window.addEventListener('service-preview-awaiting-answer', update);
    return () => window.removeEventListener('service-preview-awaiting-answer', update);
  }, []);
  const openServiceRecords = (group: string | null) => {
    setServicePreview(group);
    selectServicePreview(group);
    onStoreCategoryScenarioChange('records');
    onOpenStore();
  };
  const [scoreSelectionByCategory, setScoreSelectionByCategory] = useState(initialScoreSelection);

  useEffect(() => {
    setAcceptancePage(activePreviewPage);
    setAcceptanceModule(
      activePreviewPage === 'login'
        ? 'login'
        : activePreviewPage === 'home'
        ? 'score'
        : activePreviewPage === 'care'
          ? 'service_store'
        : activePreviewPage === 'profile'
          ? activePreviewFamilyModule === 'family_notifications' ? 'family_notifications' : activePreviewFamilyModule === 'reminders' ? 'reminders' : 'elder_binding'
          : activePreviewPage === 'messages' && activePreviewFamilyModule === 'family_messages'
            ? 'family_messages'
            : activePreviewPage === 'messages' && activePreviewFamilyModule === 'family_notifications'
              ? 'family_notifications'
              : 'family_photos'
    );
  }, [activePreviewFamilyModule, activePreviewPage]);

  const resetWorkbench = () => {
    setElderTarget('card');
    setAcceptancePage('home');
    setAcceptanceModule('score');
    setFamilyPhotoTarget('list');
    setScoreCategory('overall');
    setScoreSelectionByCategory(initialScoreSelection);
    onReset();
  };

  const changeAcceptancePage = (page: AcceptancePage) => {
    setAcceptancePage(page);
    const nextModule: AcceptanceModule = page === 'login'
      ? 'login'
      : page === 'home'
      ? 'score'
      : page === 'care'
        ? 'service_store'
      : page === 'profile'
        ? 'elder_binding'
        : page === 'messages'
          ? 'family_messages'
          : 'family_photos';
    setAcceptanceModule(nextModule);
    onCloseElderProfile();
    onCloseScoreDetails();
    onCloseFamilyReceipts();
    if (page === 'login') onOpenLogin();
    else if (page === 'home') onOpenHome();
    else if (page === 'care') onOpenStore();
    else if (page === 'profile') onOpenElderBinding();
    else if (page === 'messages') onOpenFamilyMessages();
    else onOpenFamilyPhotos();
  };

  const changeScoreCategory = (category: ScoreScenarioCategory) => {
    setScoreCategory(category);
    onReassuranceScoreScenarioChange(scoreSelectionByCategory[category]);
  };

  const changeScoreScenario = (category: ScoreScenarioCategory, scenario: ReassuranceScoreScenario) => {
    setScoreSelectionByCategory(current => ({ ...current, [category]: scenario }));
    onReassuranceScoreScenarioChange(scenario);
  };

  const changeElderTarget = (target: ElderAcceptanceTarget) => {
    setElderTarget(target);
    onHomeCareScenarioChange('normal');
    if (target === 'profile') {
      onElderProfileRadarExpandedChange(true);
      onOpenElderProfile();
    } else {
      onCloseElderProfile();
    }
  };

  return (
    <AcceptanceShell portalUrl={U2G_PORTAL_URL} contextKey={`${acceptancePage}:${acceptanceModule}`} onReset={resetWorkbench}>
      <div className="space-y-5 p-4">
        <section>
          <h3 className="text-[11px] font-extrabold text-slate-500">模块验收</h3>
          <p className="mt-0.5 text-[10px] text-slate-400">选择页面、模块和状态，在手机界面查看效果</p>
        </section>

        <section className="space-y-3" aria-label="页面与模块层级">
            <div>
              <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">一级页面</h3>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
                {([['login', '登录'], ['home', '首页'], ['messages', '家庭留言'], ['photos', '家庭相册'], ['care', '特约服务'], ['profile', '我的']] as const).map(([page, label]) => (
                  <button key={page} type="button" onClick={() => changeAcceptancePage(page)} aria-pressed={acceptancePage === page} className={`rounded-lg px-2 py-2 text-[10px] font-bold ${acceptancePage === page ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'}`}>{label}</button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="workbench-module" className="mb-2 block text-[11px] font-extrabold text-slate-500">二级模块</label>
              <select
                id="workbench-module"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                value={acceptanceModule}
                onChange={event => {
                  const nextModule = event.target.value as AcceptanceModule;
                  setAcceptanceModule(nextModule);
                  if (nextModule === 'my_city') openCity('actual');
                  if (nextModule === 'login') onOpenLogin();
                  if (acceptancePage === 'home') onOpenHome();
                  if (nextModule === 'reminders') onOpenReminders();
                  if (nextModule === 'service_store') { onStoreCategoryScenarioChange('default'); onOpenStore(); }
                  if (nextModule === 'service_records') { onStoreCategoryScenarioChange('records'); onOpenStore(); }
                  if (nextModule === 'family_messages') onOpenFamilyMessages();
                  if (nextModule === 'family_notifications') onOpenFamilyNotifications();
                  if (nextModule === 'family_photos') {
                    setFamilyPhotoTarget('list');
                    onFamilyPhotoScenarioChange('list_default');
                    onOpenFamilyPhotos();
                  }
                  if (nextModule === 'elder_binding') onOpenElderBinding();
                  if (nextModule === 'score') {
                    onCloseElderProfile();
                  } else if (nextModule === 'elder') {
                    onCloseScoreDetails();
                  } else {
                    onCloseElderProfile();
                    onCloseScoreDetails();
                    onCloseFamilyReceipts();
                  }
                }}
              >
                {acceptanceModulesByPage[acceptancePage].map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            {acceptanceModule === 'family_photos' && (
              <div>
                <label htmlFor="workbench-family-photo-target" className="mb-2 block text-[11px] font-extrabold text-slate-500">三级模块</label>
                <select
                  id="workbench-family-photo-target"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  value={familyPhotoTarget}
                  onChange={event => {
                    const nextTarget = event.target.value as FamilyPhotoAcceptanceTarget;
                    setFamilyPhotoTarget(nextTarget);
                    onFamilyPhotoScenarioChange(nextTarget === 'list' ? 'list_default' : 'compose_mixed');
                    onOpenFamilyPhotos();
                  }}
                >
                  <option value="list">家庭相册列表</option>
                  <option value="publish">发布影像弹窗</option>
                </select>
              </div>
            )}
            <p className="text-[9px] leading-relaxed text-slate-400">
              {acceptancePage === 'home'
                ? '首页只验证摘要、状态和首页弹层。'
                : acceptancePage === 'care'
                  ? '查看社区服务目录，联系服务商并查看服务协助记录。'
                : acceptancePage === 'profile'
                  ? '我的页面验证老人绑定、切换与异常状态。'
                  : acceptancePage === 'messages'
                    ? '家庭留言独立底部入口，同时承载音视频通话。'
                    : '家庭相册独立底部入口，承载相册查看与内容发布。'}
            </p>
        </section>

        <>

            {acceptanceModule === 'elder' && <section aria-label="老人信息验收对象">
              <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">验收对象</h3>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                {([
                  ['card', '老人信息卡'],
                  ['profile', '档案详情']
                ] as const).map(([target, label]) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => changeElderTarget(target)}
                    aria-pressed={elderTarget === target}
                    className={`rounded-lg px-2 py-2 text-[10px] font-bold ${elderTarget === target ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>}

            {acceptanceModule === 'elder' && (elderTarget === 'card' ? (
              <>
                <section aria-label="老人信息模块状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">模块状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">验证老人信息卡；手机位置场景请点击卡片内“查看位置”</p>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {elderScenarios.map(option => {
                      const selected = elderStatusCardScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => onElderStatusCardScenarioChange(option.value)}
                          aria-pressed={selected}
                          className={`rounded-lg px-1.5 py-2 text-[10px] font-bold transition-colors ${
                            selected
                              ? 'bg-slate-900 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section aria-label="老人信息卡交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={resetWorkbench} className="rounded-xl border border-slate-200 px-3 py-2.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-50">
                      默认状态
                    </button>
                    <button type="button" onClick={() => changeElderTarget('profile')} className="rounded-xl bg-blue-600 px-3 py-2.5 text-[11px] font-bold text-white transition-colors hover:bg-blue-500">
                      打开档案
                    </button>
                  </div>
                </section>
              </>
            ) : (
              <>
                <section aria-label="档案数据状态">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">数据状态</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {profileDataScenarios.map(option => {
                      const selected = elderProfileDataScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            onElderProfileDataScenarioChange(option.value);
                            onOpenElderProfile();
                          }}
                          aria-pressed={selected}
                          className={`rounded-lg px-2 py-2 text-[10px] font-bold ${selected ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {elderProfileDataScenario === 'normal' && (
                  <section aria-label="绑定设备状态">
                    <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">绑定设备状态</h3>
                    <div className="grid grid-cols-2 gap-1.5">
                      {profileDeviceScenarios.map(option => {
                        const selected = elderProfileDeviceScenario === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              onElderProfileDeviceScenarioChange(option.value);
                              onOpenElderProfile();
                            }}
                            aria-pressed={selected}
                            className={`rounded-lg px-2 py-2 text-[10px] font-bold ${selected ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section aria-label="老人档案交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onElderProfileRadarExpandedChange(true);
                        onOpenElderProfile();
                      }}
                      className="rounded-lg bg-blue-600 px-2 py-2 text-[10px] font-bold text-white"
                    >
                      打开档案
                    </button>
                    <button type="button" onClick={onCloseElderProfile} className="rounded-lg bg-slate-100 px-2 py-2 text-[10px] font-bold text-slate-600">关闭档案</button>
                    {elderProfileDataScenario === 'normal' && elderProfileDeviceScenario !== 'no_devices' && (
                      <>
                        <button type="button" onClick={() => onElderProfileRadarExpandedChange(true)} className={`rounded-lg px-2 py-2 text-[10px] font-bold ${elderProfileRadarExpanded ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>展开设备明细</button>
                        <button type="button" onClick={() => onElderProfileRadarExpandedChange(false)} className={`rounded-lg px-2 py-2 text-[10px] font-bold ${!elderProfileRadarExpanded ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>收起设备明细</button>
                      </>
                    )}
                  </div>
                </section>
              </>
            ))}

            {acceptanceModule === 'score' && (
              <>
                <section aria-label="安心评分状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">评分状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">按触发评分变化的数据来源分类</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                    {scoreCategoryOptions.map(category => {
                      const selected = scoreCategory === category.value;
                      const count = scoreScenarios.filter(option => option.category === category.value).length;
                      return (
                        <button
                          key={category.value}
                          type="button"
                          onClick={() => changeScoreCategory(category.value)}
                          aria-pressed={selected}
                          className={`rounded-lg px-2 py-2 text-[10px] font-bold transition-colors ${
                            selected ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {category.label}
                          <span className={`ml-1 text-[9px] ${selected ? 'text-blue-400' : 'text-slate-400'}`}>{count}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {scoreScenarios.filter(option => option.category === scoreCategory).map(option => {
                      const selected = reassuranceScoreScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => changeScoreScenario(option.category, option.value)}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? 'border-blue-300 bg-blue-50 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className={`text-[11px] ${selected ? 'text-blue-700' : 'text-slate-800'}`}>{option.label}</strong>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold ${
                              option.status === '异常预警'
                                ? 'bg-rose-100 text-rose-700'
                                : option.status === '需留意'
                                  ? 'bg-amber-100 text-amber-800'
                                  : option.status.includes('数据') || option.status === '设备离线'
                                    ? 'bg-slate-100 text-slate-600'
                                    : 'bg-emerald-50 text-emerald-700'
                            }`}>{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                          <span className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[9px] font-bold">
                            <span className={selected ? 'text-blue-700' : 'text-slate-600'}>{option.result}</span>
                            <span className="text-slate-400">{option.impact}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section aria-label="安心评分交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={onOpenScoreDetails} className="rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开评分明细</button>
                    <button type="button" onClick={onCloseScoreDetails} className="rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">关闭评分明细</button>
                  </div>
                </section>
              </>
            )}

            {acceptanceModule === 'medication' && (
              <>
                <section aria-label="今日应服药物状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">模块状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">查看当天应服药物及服用结果</p>
                  </div>
                  <div className="space-y-1.5">
                    {medicationScenarios.map(option => {
                      const selected = homeCareScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => onHomeCareScenarioChange(option.value)}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${selected ? 'border-blue-300 bg-blue-50 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className={`text-[11px] ${selected ? 'text-blue-700' : 'text-slate-800'}`}>{option.label}</strong>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold ${option.value === 'medication_expired' ? 'bg-rose-100 text-rose-700' : option.value === 'medication_overdue' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section aria-label="今日应服药物交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <button type="button" onClick={onOpenMedicationDetails} className="w-full rounded-lg bg-slate-900 px-2 py-2.5 text-[10px] font-bold text-white">打开未服用详情</button>
                </section>
              </>
            )}

            {acceptanceModule === 'activity' && (
              <>
                <section aria-label="居家活动状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">模块状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">设备、数据与连续活动状态</p>
                  </div>
                  <div className="space-y-1.5">
                    {homeActivityScenarios.map(option => {
                      const selected = homeActivityScenario === option.value;
                      const critical = option.status === '异常预警';
                      const attention = option.status === '需留意' || option.status === '设备离线';
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => onHomeActivityScenarioChange(option.value)}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? 'border-blue-300 bg-blue-50 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className={`text-[11px] ${selected ? 'text-blue-700' : 'text-slate-800'}`}>{option.label}</strong>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold ${
                              critical
                                ? 'bg-rose-100 text-rose-700'
                                : attention
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                            }`}>{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section aria-label="居家活动交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => onHomeActivityScenarioChange('normal')} className="rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">恢复正常记录</button>
                    <button type="button" onClick={onOpenElderProfile} className="rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">查看设备详情</button>
                  </div>
                </section>
              </>
            )}

            {acceptanceModule === 'family_receipts' && (
              <>
                <section aria-label="首页亲情互动状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">模块状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">首页聚合留言摘要与照片、视频反馈</p>
                  </div>
                  <div className="space-y-1.5">
                    {familyReceiptScenarios.map(option => {
                      const selected = familyReceiptScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            onOpenHome();
                            onCloseFamilyReceipts();
                            onFamilyReceiptScenarioChange(option.value);
                          }}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${selected ? 'border-orange-300 bg-orange-50 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className={`text-[11px] ${selected ? 'text-orange-800' : 'text-slate-800'}`}>{option.label}</strong>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section aria-label="首页亲情互动交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button type="button" onClick={() => onOpenFamilyReceipts('all')} className="rounded-lg bg-blue-600 px-1 py-2.5 text-[10px] font-bold text-white">全部记录</button>
                    <button type="button" onClick={() => onOpenFamilyReceipts('message')} className="rounded-lg bg-orange-50 px-1 py-2.5 text-[10px] font-bold text-orange-800">留言记录</button>
                    <button type="button" onClick={() => onOpenFamilyReceipts('photo_like')} className="rounded-lg bg-rose-50 px-1 py-2.5 text-[10px] font-bold text-rose-700">点赞记录</button>
                  </div>
                </section>
              </>
            )}

            {acceptanceModule === 'family_messages' && (
              <>
                <section aria-label="家庭留言状态">
                  <div className="mb-2"><h3 className="text-[11px] font-extrabold text-slate-500">模块状态</h3><p className="mt-0.5 text-[10px] text-slate-400">独立验证留言会话、发送、语音与家庭关系状态</p></div>
                  <div className="space-y-1.5">
                    {familyMessageScenarios.map(option => {
                      const selected = familyMessageScenario === option.value;
                      return <button key={option.value} type="button" onClick={() => { onFamilyMessageScenarioChange(option.value); onOpenFamilyMessages(); }} aria-pressed={selected} className={`w-full rounded-xl border px-3 py-2.5 text-left ${selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}><span className="flex justify-between gap-2"><strong className="text-[11px] text-slate-800">{option.label}</strong><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span></span><span className="mt-1 block text-[9px] text-slate-400">{option.description}</span></button>;
                    })}
                  </div>
                </section>
                <section aria-label="家庭留言交互"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3><button type="button" onClick={onOpenFamilyMessages} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开家庭留言</button></section>
              </>
            )}

            {acceptanceModule === 'family_calls' && (
              <>
                <section aria-label="音视频通话状态">
                  <div className="mb-2"><h3 className="text-[11px] font-extrabold text-slate-500">通话场景</h3><p className="mt-0.5 text-[10px] text-slate-400">验证呼出、来电、通话中及无人接听</p></div>
                  <div className="space-y-1.5">
                    {familyCallScenarios.map(option => {
                      const selected = familyCallScenario === option.value;
                      return <button key={option.value} type="button" onClick={() => { onFamilyCallScenarioChange(option.value); onOpenFamilyMessages(); window.setTimeout(onOpenFamilyCall, 0); }} aria-pressed={selected} className={`w-full rounded-xl border px-3 py-2.5 text-left ${selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}><span className="flex justify-between gap-2"><strong className="text-[11px] text-slate-800">{option.label}</strong><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span></span><span className="mt-1 block text-[9px] text-slate-400">{option.description}</span></button>;
                    })}
                  </div>
                </section>
                <section aria-label="音视频通话交互"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3><button type="button" onClick={() => { onOpenFamilyMessages(); window.setTimeout(onOpenFamilyCall, 0); }} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开当前通话场景</button></section>
              </>
            )}

            {acceptanceModule === 'assistance_home' && <section aria-label="在线协助首页摘要场景"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">首页摘要</h3><div className="space-y-2">{([
              ['single', '单条处理中'], ['multiple', '多条进行中'], ['mixed', '处理中 + 已完成混合'], ['empty', '无记录'], ['completed', '全部已完成 · 首页不展示']
            ] as [AssistanceScenario, string][]).map(([value, label]) => <button key={value} type="button" aria-pressed={assistanceScenario === value} onClick={() => { onAssistanceScenarioChange(value); onOpenHome(); }} className={`w-full rounded-xl border px-3 py-2.5 text-left text-[11px] font-bold ${assistanceScenario === value ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'}`}>{label}</button>)}</div></section>}
            {acceptanceModule === 'family_notifications' && (
              <>
                <section aria-label="消息列表验收状态">
                  <div className="mb-2"><h3 className="text-[11px] font-extrabold text-slate-500">验收场景</h3><p className="mt-0.5 text-[10px] text-slate-400">多类通知的默认聚合列表</p></div>
                  <div className="rounded-xl border border-blue-300 bg-blue-50 px-3 py-2.5"><span className="flex items-start justify-between gap-2"><strong className="text-[11px] text-slate-800">综合消息</strong><span className="rounded-full bg-white px-2 py-0.5 text-[8px] font-bold text-blue-700">5类通知</span></span><span className="mt-1 block text-[9px] leading-snug text-slate-500">展示在线协助、家庭留言、影像反馈、语音未接和服务预约。</span></div>
                </section>
                <section aria-label="消息列表交互"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3><button type="button" onClick={onOpenFamilyNotifications} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开消息</button></section>
                <section aria-label="在线协助验收场景"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">在线协助</h3><p className="mb-2 text-[10px] text-slate-400">仅切换事件及本人查看状态，不触发外部通知。</p><div className="space-y-2">{([
                  ['single', '单条处理中'], ['multiple', '多条进行中'], ['mixed', '处理中 + 已完成混合'], ['empty', '无记录'], ['unread_processing', '未读 · 处理中'], ['read_processing', '已读 · 处理中'], ['completed', '已完成 · 有结果'], ['notification_missing', '无通知 · 列表可查'], ['waiting', '待接听']
                ] as [AssistanceScenario, string][]).map(([value, label]) => <button key={value} type="button" aria-pressed={assistanceScenario === value} onClick={() => onAssistanceScenarioChange(value)} className={`w-full rounded-xl border px-3 py-2.5 text-left text-[11px] font-bold ${assistanceScenario === value ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'}`}>{label}</button>)}</div></section>
              </>
            )}

            {acceptanceModule === 'reminders' && (
              <>
                <section aria-label="提醒事项交互场景">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">交互场景</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">仅验证提醒定义的新增、编辑和删除</p>
                  </div>
                  <div className="space-y-1.5">
                    {reminderScenarios.map(option => {
                      const selected = reminderScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            onReminderScenarioChange(option.value);
                            onOpenReminders();
                          }}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left ${selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className="text-[11px] text-slate-800">{option.label}</strong>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
                <section aria-label="提醒事项交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <button type="button" onClick={onOpenReminders} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开提醒事项</button>
                </section>
              </>
            )}

            {acceptanceModule === 'my_city' && <>
              <section aria-label="我的城市场景"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">城市共享场景</h3><p className="mb-2 text-[10px] text-slate-400">场景数据独立，不覆盖已保存城市。当前支持新加坡、上海、温哥华；实际共享仅限同浏览器、同主机的本地预览。</p><div className="space-y-1.5">{[
                ['empty', '尚未共享', '未设置', '选择城市后直接保存。'],
                ['shared', '已共享城市', '已共享', '选择新城市后立即更新。'],
                ['denied', '定位权限未允许', '可手选', '拒绝定位保留已保存城市。'],
                ['failed', '城市识别失败', '可重试', '识别失败保留已保存城市，可手动选择。'],
              ].map(([value, label, status, description]) => <button key={value} type="button" aria-pressed={cityScenario === value} onClick={() => openCity(value)} className={`w-full rounded-xl border px-3 py-2.5 text-left ${cityScenario === value ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}><span className="flex items-start justify-between gap-2"><strong className="text-[11px] text-slate-800">{label}</strong><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{status}</span></span><span className="mt-1 block text-[9px] text-slate-400">{description}</span></button>)}</div></section>
              <section><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3><button type="button" onClick={() => openCity('actual')} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开我的城市</button><button type="button" onClick={() => openCity(cityScenario)} className="mt-2 w-full rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">重置当前城市场景</button></section>
            </>}
            {acceptanceModule === 'service_records' && (
              <>
                <section aria-label="服务协助记录场景">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">记录场景</h3>
                  <div className="space-y-1.5">
                    {([
                      ['intent', '联系动态', '查看老人联系服务商后的进展。'],
                      ['help', '请家人帮忙', '拨号后可再次联系，约好后直接确认。'],
                    ] as const).map(([group, label, description]) => (
                      <button key={group} type="button" onClick={() => openServiceRecords(group)}
                        aria-pressed={servicePreview === group}
                        className={`w-full rounded-xl border px-3 py-2.5 text-left ${servicePreview === group ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}>
                        <span className="flex items-start justify-between gap-2">
                          <strong className="text-[11px] text-slate-800">{label}</strong>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">交互场景</span>
                        </span>
                        <span className="mt-1 block text-[9px] text-slate-400">{description}</span>
                      </button>
                    ))}
                  </div>
                </section>
                {servicePreview && <section aria-label="预览状态">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">预览状态</h3>
                  <div className="space-y-1.5">
                    {['', '待处理', '处理中', '已处理', ...(previewFilter.group === 'intent' ? [] : ['已失效'])].map(status => (
                      <button key={status} type="button" aria-pressed={previewFilter.status === status}
                        onClick={() => window.dispatchEvent(new CustomEvent('service-preview-select-filter', { detail: status }))}
                        className={`w-full rounded-xl border px-3 py-2.5 text-left ${previewFilter.status === status ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}>
                        <span className="flex items-start justify-between gap-2">
                          <strong className="text-[11px] text-slate-800">{status || '全部状态'}</strong>
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{status || '全部'}</span>
                        </span>
                        <span className="mt-1 block text-[9px] leading-snug text-slate-400">{({ '': '展示当前场景的全部记录。', '待处理': '查看尚待回应或联系的服务记录。', '处理中': '查看正在联系与确认的服务记录。', '已处理': '查看已完成处理的结果与进展。', '已失效': '查看超过处理时限的服务记录。' } as Record<string, string>)[status]}</span>
                      </button>
                    ))}
                  </div>
                </section>}
                <section aria-label="服务协助记录交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <button type="button" onClick={() => openServiceRecords(null)} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开实际记录</button>
                  {canReturnFromCall && <button type="button" onClick={() => window.dispatchEvent(new Event('service-preview-return'))} className="mt-2 w-full rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">模拟拨号返回</button>}
                  {awaitingAnswer && ([
                    ['booked', '模拟老人答复：已约好'],
                    ['help', '模拟老人答复：请家人帮忙'],
                    ['unneeded', '模拟老人答复：暂时不需要了'],
                  ] as const).map(([answer, label]) => (
                    <button key={answer} type="button" onClick={() => window.dispatchEvent(new CustomEvent('service-preview-elder-answer', { detail: answer }))} className="mt-2 w-full rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">{label}</button>
                  ))}
                  {!servicePreview && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) && <button type="button" onClick={() => { resetServiceDemoBaseline(); openServiceRecords(null); }} className="mt-2 w-full rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">重置本地演示记录</button>}
                  {servicePreview && <button type="button" onClick={() => openServiceRecords(servicePreview)} className="mt-2 w-full rounded-lg bg-slate-100 px-2 py-2.5 text-[10px] font-bold text-slate-600">重置当前场景</button>}
                </section>
              </>
            )}
            {acceptanceModule === 'service_store' && (
              <>
                <section aria-label="服务目录场景">
                  <div className="mb-2"><h3 className="text-[11px] font-extrabold text-slate-500">服务与社区场景</h3><p className="mt-0.5 text-[10px] text-slate-400">验证服务明细与价格、社区覆盖、停用、空状态与重试</p></div>
                  <div className="space-y-1.5">{storeScenarios.map(option => {
                    const selected = storeCategoryScenario === option.value;
                    return <button key={option.value} type="button" onClick={() => { onStoreCategoryScenarioChange(option.value); onOpenStore(); }} aria-pressed={selected} className={`w-full rounded-xl border px-3 py-2.5 text-left ${selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}><span className="flex items-start justify-between gap-2"><strong className="text-[11px] text-slate-800">{option.label}</strong><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span></span><span className="mt-1 block text-[9px] text-slate-400">{option.description}</span></button>;
                  })}</div>
                </section>
                <section aria-label="服务目录交互"><h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3><button type="button" onClick={onOpenStore} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开服务目录</button></section>
              </>
            )}

            {acceptanceModule === 'login' && (
              <>
                <section aria-label="子女登录状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">登录状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">手机号、验证码与必要失败反馈</p>
                  </div>
                  <div className="space-y-1.5">
                    {loginScenarios.map(option => {
                      const selected = loginScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            onLoginScenarioChange(option.value);
                            onOpenLogin();
                          }}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left ${selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className="text-[11px] text-slate-800">{option.label}</strong>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
                <section aria-label="子女登录交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <button type="button" onClick={onOpenLogin} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开登录页</button>
                </section>
              </>
            )}

            {acceptanceModule === 'elder_binding' && (
              <>
                <section aria-label="老人绑定状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">绑定状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">手机号查找、老人确认与家庭关系；切换场景会重置本模块申请。</p>
                  </div>
                  <div className="space-y-1.5">
                    {elderBindingScenarios.map((option, index) => {
                      const selected = elderBindingScenario === option.value;
                      return (
                        <React.Fragment key={option.value}>
                        {(index === 0 || option.value === 'network_error' || option.value === 'already_bound') && <h4 className="pt-2 text-[10px] font-bold text-slate-500">{option.value === 'network_error' ? '交互条件' : '可见状态'}</h4>}
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            onElderBindingScenarioChange(option.value);
                            onOpenElderBinding();
                          }}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left ${selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className="text-[11px] text-slate-800">{option.label}</strong>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </section>
                <section aria-label="老人绑定交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <button type="button" onClick={onOpenElderBinding} className="w-full rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">打开绑定老人</button>
                </section>
              </>
            )}

            {acceptanceModule === 'family_photos' && familyPhotoTarget === 'list' && (
              <section aria-label="家庭相册列表状态">
                <div className="mb-2">
                  <h3 className="text-[11px] font-extrabold text-slate-500">列表状态</h3>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">点击后直接在手机界面查看对应效果。</p>
                </div>
                <div className="space-y-1.5">
                  {familyPhotoListScenarios.map(rule => (
                    <button
                      key={rule.value}
                      type="button"
                      onClick={() => {
                        onFamilyPhotoScenarioChange(rule.value);
                        onOpenFamilyPhotos();
                      }}
                      aria-pressed={familyPhotoScenario === rule.value}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${familyPhotoScenario === rule.value ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <strong className="text-[11px] text-slate-800">{rule.label}</strong>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{rule.status}</span>
                      </span>
                      <span className="mt-1 block text-[9px] leading-snug text-slate-400">{rule.description}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {acceptanceModule === 'family_photos' && familyPhotoTarget === 'publish' && (
              <section aria-label="发布影像弹窗状态">
                <div className="mb-2">
                  <h3 className="text-[11px] font-extrabold text-slate-500">弹窗状态</h3>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">选择状态后打开发布照片或视频弹窗。</p>
                </div>
                <div className="space-y-1.5">
                  {familyPhotoPublishScenarios.map(rule => (
                    <button key={rule.value} type="button" onClick={() => { onFamilyPhotoScenarioChange(rule.value); onOpenFamilyPhotos(); }} aria-pressed={familyPhotoScenario === rule.value} className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${familyPhotoScenario === rule.value ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                      <span className="flex items-start justify-between gap-2"><strong className="text-[11px] text-slate-800">{rule.label}</strong><span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-600">{rule.status}</span></span>
                      <span className="mt-1 block text-[9px] leading-snug text-slate-400">{rule.description}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {acceptanceModule === 'today_feed' && (
              <>
                <section aria-label="今日动态状态">
                  <div className="mb-2">
                    <h3 className="text-[11px] font-extrabold text-slate-500">模块状态</h3>
                    <p className="mt-0.5 text-[10px] text-slate-400">记录、计划与数据读取状态</p>
                  </div>
                  <div className="space-y-1.5">
                    {careFeedScenarios.map(option => {
                      const selected = careFeedScenario === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => onCareFeedScenarioChange(option.value)}
                          aria-pressed={selected}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${selected ? 'border-blue-300 bg-blue-50 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <strong className={`text-[11px] ${selected ? 'text-blue-700' : 'text-slate-800'}`}>{option.label}</strong>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold ${option.value === 'medication_overdue' ? 'bg-amber-100 text-amber-800' : option.value === 'data_error' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{option.status}</span>
                          </span>
                          <span className="mt-1 block text-[9px] leading-snug text-slate-400">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section aria-label="今日动态交互">
                  <h3 className="mb-2 text-[11px] font-extrabold text-slate-500">交互动作</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => onCareFeedScenarioChange('seven_types')} className="rounded-lg bg-blue-600 px-2 py-2.5 text-[10px] font-bold text-white">查看完整类型</button>
                    <button type="button" onClick={() => onCareFeedScenarioChange('medication_overdue')} className="rounded-lg bg-amber-50 px-2 py-2.5 text-[10px] font-bold text-amber-800">用药超时</button>
                    <button type="button" onClick={onOpenMedicationDetails} className="col-span-2 rounded-lg bg-slate-900 px-2 py-2.5 text-[10px] font-bold text-white">打开超时用药详情</button>
                  </div>
                </section>
              </>
            )}
        </>
      </div>

      <div className="border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={onToggleSimulator}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900"
        >
          {showSimulator ? <X size={14} /> : <Cpu size={14} />}
          {showSimulator ? '关闭设备状态控制' : '打开设备状态控制'}
        </button>
      </div>
    </AcceptanceShell>
  );
}
