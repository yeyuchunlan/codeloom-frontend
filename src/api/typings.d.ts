declare namespace API {
  type AppAddRequest = {
    initPrompt?: string
  }

  type AppAdminUpdateRequest = {
    id?: number
    appName?: string
    cover?: string
    priority?: number
  }

  type AppBuildRequest = {
    appId?: number
  }

  type AppChatCancelRequest = {
    appId?: number
  }

  type AppDeployRequest = {
    appId?: number
  }

  type AppQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    id?: number
    appName?: string
    cover?: string
    initPrompt?: string
    codeGenType?: string
    deployKey?: string
    priority?: number
    userId?: number
  }

  type AppUpdateRequest = {
    id?: number
    appName?: string
  }

  type AppVO = {
    id?: number
    appName?: string
    cover?: string
    initPrompt?: string
    codeGenType?: string
    deployKey?: string
    deployedTime?: string
    priority?: number
    userId?: number
    createTime?: string
    updateTime?: string
    user?: UserVO
  }

  type BaseResponseAppVO = {
    code?: number
    data?: AppVO
    message?: string
  }

  type BaseResponseBoolean = {
    code?: number
    data?: boolean
    message?: string
  }

  type BaseResponseBuildStatusVO = {
    code?: number
    data?: BuildStatusVO
    message?: string
  }

  type BaseResponseChatEventLog = {
    code?: number
    data?: ChatEventLog
    message?: string
  }

  type BaseResponseFileContent = {
    code?: number
    data?: FileContent
    message?: string
  }

  type BaseResponseListChatEventSummaryVO = {
    code?: number
    data?: ChatEventSummaryVO[]
    message?: string
  }

  type BaseResponseListFileNode = {
    code?: number
    data?: FileNode[]
    message?: string
  }

  type BaseResponseLoginUserVO = {
    code?: number
    data?: LoginUserVO
    message?: string
  }

  type BaseResponseLong = {
    code?: number
    data?: number
    message?: string
  }

  type BaseResponsePageAppVO = {
    code?: number
    data?: PageAppVO
    message?: string
  }

  type BaseResponsePageChatEventAppSummaryVO = {
    code?: number
    data?: PageChatEventAppSummaryVO
    message?: string
  }

  type BaseResponsePageChatHistory = {
    code?: number
    data?: PageChatHistory
    message?: string
  }

  type BaseResponsePageChatTurnSummaryVO = {
    code?: number
    data?: PageChatTurnSummaryVO
    message?: string
  }

  type BaseResponsePageUserVO = {
    code?: number
    data?: PageUserVO
    message?: string
  }

  type BaseResponseString = {
    code?: number
    data?: string
    message?: string
  }

  type BuildStatusVO = {
    appId?: number
    status?: string
    stage?: string
    message?: string
    updatedTime?: number
  }

  type ChatEventAppQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    keyword?: string
  }

  type ChatEventAppSummaryVO = {
    appId?: number
    appName?: string
    codeGenType?: string
    userId?: number
    turnCount?: number
    eventCount?: number
    errorCount?: number
    lastEventTime?: string
  }

  type ChatEventLog = {
    id?: number
    appId?: number
    memoryId?: string
    turnId?: string
    seq?: number
    round?: number
    codeGenType?: string
    role?: string
    eventType?: string
    content?: string
    reasoningContent?: string
    toolCalls?: string
    toolCallId?: string
    toolName?: string
    toolResult?: string
    userId?: number
    createTime?: string
  }

  type ChatEventQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    appId?: number
    turnId?: string
  }

  type ChatEventSummaryVO = {
    id?: number
    turnId?: string
    seq?: number
    round?: number
    eventType?: string
    role?: string
    toolName?: string
    createTime?: string
    contentLength?: number
    reasoningLength?: number
    toolResultLength?: number
    contentPreview?: string
  }

  type ChatHistory = {
    id?: number
    message?: string
    reasoningContent?: string
    messageType?: string
    appId?: number
    userId?: number
    createTime?: string
    updateTime?: string
    isDelete?: number
  }

  type ChatHistoryQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    id?: number
    message?: string
    messageType?: string
    appId?: number
    userId?: number
    lastCreateTime?: string
  }

  type ChatTurnQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    appId?: number
  }

  type ChatTurnSummaryVO = {
    turnId?: string
    startTime?: string
    endTime?: string
    toolRounds?: number
    eventCount?: number
    toolCount?: number
    status?: string
    userPreview?: string
  }

  type DeleteRequest = {
    id?: number
  }

  type FileContent = {
    path?: string
    size?: number
    content?: string
  }

  type FileNode = {
    name?: string
    path?: string
    type?: string
  }

  type getAppVOByIdParams = {
    id: number
  }

  type getBuildStatusParams = {
    appId: number
  }

  type getEventByIdParams = {
    id: number
  }

  type getFileContentParams = {
    appId: number
    path: string
  }

  type getFileTreeParams = {
    appId: number
  }

  type listAppChatHistoryParams = {
    appId: number
    pageSize?: number
    lastCreateTime?: string
  }

  type LoginUserVO = {
    id?: number
    userAccount?: string
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
    createTime?: string
    updateTime?: string
  }

  type PageAppVO = {
    records?: AppVO[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type PageChatEventAppSummaryVO = {
    records?: ChatEventAppSummaryVO[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type PageChatHistory = {
    records?: ChatHistory[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type PageChatTurnSummaryVO = {
    records?: ChatTurnSummaryVO[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type PageUserVO = {
    records?: UserVO[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type UserAddRequest = {
    userName?: string
    userAccount?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
  }

  type UserLoginRequest = {
    userAccount?: string
    userPassword?: string
  }

  type UserPasswordUpdateRequest = {
    oldPassword?: string
    newPassword?: string
    checkPassword?: string
  }

  type UserQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    id?: number
    userName?: string
    userAccount?: string
    userProfile?: string
    userRole?: string
  }

  type UserRegisterRequest = {
    userAccount?: string
    userPassword?: string
    checkPassword?: string
  }

  type UserSelfUpdateRequest = {
    userName?: string
    userProfile?: string
    userAvatar?: string
  }

  type UserUpdateRequest = {
    id?: number
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
  }

  type UserVO = {
    id?: number
    userAccount?: string
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
    createTime?: string
  }
}
