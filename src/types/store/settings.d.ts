type CreateItemPosition = 'top' | 'bottom';
type ListPageViewMode = 'single-column' | 'dual-column';
type EditorCommonDisplayMode = 'expanded' | 'collapsed' | 'hidden';
type EditorSectionFoldMode = 'expanded' | 'collapsed';
type EditorGroupingMode = 'edit-only' | 'disabled' | 'always';
type ActionButtonsDisplayMode = 'responsive' | 'compact' | 'loose';
type GistUploadMode = 'base64' | 'plaintext' | 'age';
type DownloadTokenStrategy = 'ask' | 'overwrite' | 'keep';
type ImageFit = import('@/utils/iconFit').ImageFit;

interface GistBackupSyncOptions {
  keep?: string[];
  encode?: GistUploadMode;
  tokenStrategy?: Exclude<DownloadTokenStrategy, 'ask'>;
}

type SettingsStoreState = SettingsBase & SettingsPostData;

interface SettingsBase {
  syncTime: number;
  avatarUrl: string;
  artifactStore: string;
  artifactStoreStatus?: string;
  ageSecretKey: string;
  hasFetchedSettings: boolean;
  hasRemoteAppearanceSetting: boolean;
  hasRemoteEditorGroupingMode: boolean;
  hasCachedEditorGroupingMode: boolean;
  hasCachedAppearanceNavigationSetting: boolean;
  // ishostApi: string;
}

interface SettingsPostData {
  syncPlatform?: string;
  gistToken?: string;
  "age-secret-key"?: string;
  githubProxy?: string;
  githubApiUrl?: string;
  githubApiTimeout?: string;
  artifactSyncBatchSize?: string;
  githubProxyRegex?: string;
  githubUser?: string;
  defaultProxy?: string;
  defaultUserAgent?: string;
  defaultFlowUserAgent?: string;
  defaultTimeout?: string;
  backendRequestConcurrency?: string;
  backendRequestConcurrencyWaitTime?: string;
  cacheThreshold?: string;
  resourceCacheTtl?: string;
  headersCacheTtl?: string;
  scriptCacheTtl?: string;
  logsMaxCount?: string;
  theme?: {
    auto: boolean;
    name?: CustomTheme;
    dark: CustomTheme;
    light: CustomTheme;
  };
  gistUpload?: GistUploadMode;
  gistDownloadTokenStrategy?: DownloadTokenStrategy;
  tagOrder?: string[];
  customTags?: string[];
  appearanceSetting?: {
    isSimpleMode?: boolean; // 简洁模式
    isLeftRight?: boolean; // 卡片右滑呼出
    isDefaultIcon?: boolean; // 恢复默认图标
    isShowIcon?: boolean; // 展示图标
    iconFit?: ImageFit; // 图标填充模式
    isIconColor?: boolean; // 自定义图标使用原始颜色
    isEditorCommon?: boolean; // 展示编辑页常用配置(旧版兼容)
    editorCommonDisplayMode?: EditorCommonDisplayMode; // 编辑页常用配置展示模式
    manualSubscriptionsDisplayMode?: EditorSectionFoldMode; // 手动选择的订阅展示模式
    editorGroupingMode?: EditorGroupingMode; // 详情页分组模式
    actionButtonsDisplayMode?: ActionButtonsDisplayMode; // 节点/文件操作按钮展示模式
    isSimpleReicon?: boolean; // 展示订阅刷新按钮
    isSimpleShowRemark?: boolean; // 展示简洁模式下的备注
    isSubItemMenuFold?: boolean; // 订阅项菜单折叠
    showFloatingRefreshButton?: boolean; // 显示悬浮刷新按钮
    showFloatingAddButton?: boolean; // 显示悬浮添加按钮
    createItemPosition?: CreateItemPosition; // 新建条目插入位置
    displayPreviewInWebPage?: boolean; // 在网页中预览
    invalidShareFakeNode?: boolean; // 无效分享返回假节点(防客户端缓存)
    istabBar?: boolean; // 隐藏 "Gist 同步" 页
    istabBar2?: boolean; // 隐藏 "文件" 页
    istabBar3?: boolean; // 隐藏 "分享" 页
    subProgressStyle?: string; // 订阅进度样式
    hidePublicLinkActionButton?: boolean; // 隐藏 public-link-action 按钮
    listPageViewMode?: ListPageViewMode; // 列表页视图模式
    listPageViewModeInWideScreenNarrowMode?: ListPageViewMode; // 宽屏窄导航下列表页视图模式
    useNarrowModeOnWideScreen?: boolean; // 宽屏下使用窄屏导航模式
  },
}

interface StoragePostData {
  content: String;
}

type CustomTheme = "light" | "dark";
