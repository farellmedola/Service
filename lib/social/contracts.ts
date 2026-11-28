export type SocialPlatformKey = "facebook" | "instagram" | "tiktok" | "linkedin" | "youtube" | "x";

export interface SocialAccountProfile {
  platformAccountId: string;
  username: string;
  displayName?: string;
  profileUrl?: string;
  avatarUrl?: string;
}

export interface OAuthStartCommand {
  organizationId: string;
  redirectUri: string;
  state: string;
  scopes: string[];
  codeChallenge: string;
  codeChallengeMethod: "S256";
}

export interface OAuthTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes: string[];
  tokenType: string;
}

export interface OAuthCallbackCommand {
  code: string;
  redirectUri: string;
  codeVerifier: string;
}

export interface SocialMediaAsset {
  url: string;
  mimeType: string;
  altText?: string;
}

export interface PublishSocialPostCommand {
  text: string;
  assets?: SocialMediaAsset[];
  idempotencyKey: string;
}

export interface PublishedSocialPost {
  platformPostId: string;
  permalink?: string;
  publishedAt: Date;
}

export interface SocialMetricSnapshot {
  capturedAt: Date;
  impressions?: number;
  reach?: number;
  engagements?: number;
  clicks?: number;
  followers?: number;
  rawMetrics: Record<string, number | string | boolean | null>;
}

/** Access tokens and refresh tokens are secrets: never log or return them to clients. */
export interface SocialPlatformAdapter {
  readonly key: SocialPlatformKey;
  readonly supportedScopes: readonly string[];
  readonly supportsPublishing: boolean;
  readonly supportsAnalytics: boolean;
  createAuthorizationUrl(command: OAuthStartCommand): Promise<string>;
  exchangeAuthorizationCode(command: OAuthCallbackCommand): Promise<OAuthTokenSet>;
  refreshAccessToken?(tokens: OAuthTokenSet): Promise<OAuthTokenSet>;
  getAccountProfile(tokens: OAuthTokenSet): Promise<SocialAccountProfile>;
  publishPost?(tokens: OAuthTokenSet, command: PublishSocialPostCommand): Promise<PublishedSocialPost>;
  getMetrics?(tokens: OAuthTokenSet, platformAccountId: string, since: Date, until: Date): Promise<SocialMetricSnapshot[]>;
}
