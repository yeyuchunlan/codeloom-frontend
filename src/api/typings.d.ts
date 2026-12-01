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

  type BaseResponseBuildStatusVO = {
    code?: number
    data?: BuildStatusVO
    message?: string
  }

  type BuildStatusVO = {
    appId?: number
    status?: string
    stage?: string
    message?: string
    updatedTime?: string | number
  }

  type BaseResponseBoolean = {
    code?: number
    data?: boolean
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

  type BaseResponsePageChatHistory = {
    code?: number
    data?: PageChatHistory
    message?: string
  }

  type BaseResponsePageChatEventAppSummary = {
    code?: number
    data?: PageChatEventAppSummary
    message?: string
  }

  type BaseResponsePageChatTurnSummary = {
    code?: number
    data?: PageChatTurnSummary
    message?: string
  }

  type BaseResponseListChatEventSummary = {
    code?: number
    data?: ChatEventSummary[]
    message?: string
  }

  type BaseResponseChatEventLog = {
    code?: number
    data?: ChatEventLog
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

  type BaseResponseUser = {
    code?: number
    data?: User
    message?: string
  }

  type BaseResponseUserVO = {
    code?: number
    data?: UserVO
    message?: string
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

  type ChatEventAppQueryRequest = {
    keyword?: string
    pageNum?: number
    pageSize?: number
  }

  type ChatTurnQueryRequest = {
    appId?: number
    pageNum?: number
    pageSize?: number
  }

  type ChatEventQueryRequest = {
    appId?: number
    turnId?: string
    pageNum?: number
    pageSize?: number
  }

  type ChatEventAppSummary = {
    appId?: number
    appName?: string
    codeGenType?: string
    userId?: number
    turnCount?: number
    eventCount?: number
    errorCount?: number
    lastEventTime?: string
  }

  type ChatTurnSummary = {
    turnId?: string
    startTime?: string
    endTime?: string
    toolRounds?: number
    eventCount?: number
    toolCount?: number
    status?: string
    userPreview?: string
  }

  type ChatEventSummary = {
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

  type chatToGenCodeParams = {
    appId: number
    message: string
  }

  type DeleteRequest = {
    id?: number
  }

  type getBuildStatusParams = {
    appId: number
  }

  type getEventByIdParams = {
    id: number
  }

  type getAppVOByIdByAdminParams = {
    id: number
  }

  type getAppVOByIdParams = {
    id: number
  }

  type getUserByIdParams = {
    id: number
  }

  type getUserVOByIdParams = {
    id: number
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

  type PageChatHistory = {
    records?: ChatHistory[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type PageChatEventAppSummary = {
    records?: ChatEventAppSummary[]
    pageNumber?: number
    pageSize?: number
    totalPage?: number
    totalRow?: number
    optimizeCountQuery?: boolean
  }

  type PageChatTurnSummary = {
    records?: ChatTurnSummary[]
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

  type ServerSentEventString = true

  type serveStaticResourceParams = {
    deployKey: string
  }

  type User = {
    id?: number
    userAccount?: string
    userPassword?: string
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
    editTime?: string
    createTime?: string
    updateTime?: string
    isDelete?: number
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

  type UserPasswordUpdateRequest = {
    oldPassword?: string
    newPassword?: string
    checkPassword?: string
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
