// Only UI terms and the built-in fictional examples are translated. Live records
// and the source viewer always preserve the project's exact text.
globalThis.workbenchLanguage = {
  terms: {
    'Discovery':'科研选题', 'Processed':'已处理', 'General':'通用方案', 'Coding':'代码修改', 'Improvement':'改进现有成果',
    'Investigation':'查找原因', 'Document review':'文稿复核', 'Light engineering':'小范围修改',
    'Synthesis':'整理结论', 'Read':'已读','Unread':'未读','Monitored':'跟进中','Validated':'已检查',
    'Queued':'已排队', 'Dispatched':'已安排','Disabled':'已关闭','Consumed':'已查看','Processing':'处理中', 'Pending approval':'等待同意', 'Ready for dispatch':'可以开始', 'Ready for review':'待复核',
    'Not started':'尚未开始', 'Draft':'草稿', 'Pending execution':'等待执行', 'Waiting':'等待中',
    'Handed back':'等待回复','Final':'最终版', 'Unverified':'未验证', 'In review':'复核中',
    'Unknown':'未知', 'Not recorded':'未记录', 'In progress':'进行中', 'Ready':'可以开始', 'Completed':'已完成',
    'Pending preflight':'待检查', 'Awaiting review':'待复核', 'Awaiting revision':'待修改', 'Awaiting acceptance':'待验收',
    'Waiting user':'需要你回答', 'Pending':'待处理', 'Paused':'已暂停', 'Active':'进行中', 'Review':'复核',
    'Failed':'失败', 'Blocked':'遇到阻碍', 'Running':'执行中', 'Cancelled':'已取消', 'Pending review':'待复核',
    'Succeeded':'成功', 'Checked':'已检查', 'Delivered':'已交付', 'Accepted':'已验收', 'Assigned':'已分配',
    'Needs review':'待核实', 'Current':'当前版本', 'Superseded':'已有新版', 'Withdrawn':'已撤回',
    'Evidence':'证据', 'Source':'资料', 'Proposal':'方案', 'Decision':'决定', 'Claim':'观点', 'Question':'问题',
    'Evaluation':'评估', 'Checkpoint':'阶段记录', 'Counterexample':'反例', 'Hypothesis':'假设', 'Experiment':'实验',
    'Derived':'推导所得', 'Conjecture':'尚属推测', 'Supported':'有证据支持', 'Refuted':'已被推翻', 'Insufficient':'证据不足',
    'Patch':'修改', 'Validation':'检查', 'Message':'消息', 'Submitted':'已提交', 'Passed':'通过', 'Shared':'共享',
    'Independent review':'独立复核', 'Research lead':'研究负责人', 'Experiment planning':'实验设计', 'Implementation':'实现',
    'Source investigation':'资料核实', 'Engineering review':'工程复核', 'Analysis':'分析', 'Review and integration':'复核与整合',
    'Research':'研究', 'Lead':'负责人', 'Coordinator':'协调人', 'Review and verification':'检查与验证',
    'Bridge':'团队协作', 'Records':'项目文档', 'Memory':'项目记录', 'Missing':'未创建', 'Empty':'暂无记录',
    'Error':'读取失败', 'Unreadable':'无法读取', 'Unavailable':'不可用', 'Unsupported':'暂不支持',
    'Off':'关闭', 'Observe':'只预览', 'Auto':'自动', 'High':'高', 'Low':'低', 'Normal':'普通', 'Urgent':'紧急',
    'Healthy':'正常', 'Idle':'空闲', 'Simulated':'模拟', 'Blind review':'独立复核', 'Blind analysis':'独立分析',
    'Parallel':'并行', 'Investigate':'调查', 'Milestone':'分阶段', 'Single':'单人', 'Max':'最高', 'Medium':'中等',
    'Awaiting lead':'等待负责人接手', 'Needs plan':'等待制定计划', 'Needs approval':'等待确认范围',
    'Prepared':'已准备', 'Needs specification':'等待补充要求', 'Pending dispatch':'等待开始'
  },
  tasks: {
    'task-101':['确定参照信号的作用','列出哪些条件能帮我们分辨仪器误差和真实的水质变化。'],
    'task-102':['检查缺失数据对结论的影响','尝试找出一种情况，看看缺失记录是否会让我们误判仪器偏差。'],
    'task-103':['修正估算方法的适用范围','标出哪些结论只适用于已有记录，哪些可以推广到整个河口。'],
    'task-104':['生成模拟观测数据','用已知误差生成一组数据，供其他成员核对估算结果。'],
    'task-105':['复查数据格式和重复结果','检查模拟数据的结构，并确认使用相同设置能否得到相同结果。'],
    'task-106':['设计两组对照实验','比较参照信号稳定和变化时的结果，确保其他条件一致。'],
    'task-107':['核实传感器的校准记录','需要查清校准数据来自哪里，现有项目资料还没有附上这份记录。'],
    'task-108':['整理下一轮研究建议','整理已经确认的结果、尚不确定的部分和下一步建议。']
  },
  evidence: {
    101:['稳定的参照信号可帮助识别仪器偏差','如果参照信号不变，可以尝试从读数中分离出仪器本身的偏差。'],
    102:['缺失记录可能改变整体判断','如果数据只在某些情况下缺失，现有样本可能无法代表整个观测期。'],
    103:['区分观测结果和推测','分别报告实际记录到的现象和对整个河口的推断。'],
    104:['最初的模拟数据少了一列','生成的数据缺少必要信息，需要重新检查格式。'],
    105:['保持观测范围一致，再比较两组条件','用同一批观测点测试参照信号稳定和变化时的差异。'],
    106:['尚未找到现场校准记录','目前无法独立核实参照仪器是否稳定。'],
    107:['两次读数之差可以衡量仪器偏差','这个早期解释忽略了一些数据缺失的情形，已被新版本替代。'],
    108:['程序检查通过，研究结论仍待验证','模拟数据可以重复生成，但还不能说明实际水质是否发生了变化。']
  },
  scopes: {
    101:'相同观测条件下的模拟数据',102:'只在部分条件下缺失的数据',103:'第 103 项任务的修订稿',
    104:'仅适用于第 301 份修改',105:'模拟对照方案，尚未授权执行',106:'计划中的现场研究',
    107:'已被取代的早期草稿',108:'示例中的全部检查记录'
  },
  previews: {
    'message-201':'请先核对参照条件，再讨论怎样对比。','message-202':'如果参照信号也在变化，就可能得到同样的读数。',
    'message-203':'已记录这些条件，还需要核对观测范围。','message-204':'两组数据使用相同的信号，只改变参照条件。',
    'message-205':'初稿已列出信号和缺失数据，下一步请检查数据格式。','message-206':'请检查第一版数据的格式和可重复性。',
    'message-207':'如果记录是否缺失与参照值有关，就可能使对比产生偏差。','message-208':'第一版数据遗漏了一个传感器维度，检查已经记录这个问题。',
    'message-209':'新版结论只针对已经观测到的数据。能否推广到整体，还需要进一步核实。','message-210':'请先说明什么现象能区分两个原因。这次只写方案。',
    'message-211':'没有附上现场校准日志。缺少日志并不能证明参照仪器不稳定。','message-212':'新版已保留传感器维度，旧版仍可追溯。',
    'message-213':'请分别报告程序检查、基于假设的推断和已经验证的结果。','message-214':'新版格式已通过检查，可重复性另有记录，仍待复核。',
    'message-215':'请确认缩小后的结论是否仍回答了研究问题，并标出哪些数据还不完整。',
    'patch-301':'准备第一版测试数据。','patch-302':'修正了缺失的传感器维度。','patch-303':'只对有记录的时间段作出判断。',
    'validation-401':'模拟数据少了一列。','validation-402':'修正后的数据符合预期格式。','validation-403':'相同设置下的模拟结果可以重复得到。'
  },
  activity: {
    'message-201':'请求核对参照条件', 'message-202':'回复了参照条件的核对请求', 'message-203':'补充了参照条件',
    'message-204':'建议区分两种参照条件', 'message-205':'回复了对照方案', 'message-206':'请求检查数据格式',
    'message-207':'发现数据缺失会改变判断', 'message-208':'回复了数据格式检查', 'message-209':'提交了适用范围的修改意见',
    'message-210':'建议增加一次对照观测', 'message-211':'尚未找到原始校准记录', 'message-212':'补充了对照条件',
    'message-213':'提醒团队保留未解决的问题', 'message-214':'回复了数据检查结果', 'message-215':'建议在结论里说明数据缺口',
    'patch-301':'提交了第一版模拟数据', 'patch-302':'更新了模拟数据', 'patch-303':'修改了结论的适用范围',
    'validation-401':'记录了数据检查结果', 'validation-402':'检查了模拟数据的格式', 'validation-403':'检查了数据能否重复生成'
  }
};
