import { Request, Response } from 'express';
import { SupportedPlatformId } from '../integrations/platformRegistry.js';
import * as integrationsService from '../services/integrations.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSupportedPlatforms = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(req, res, integrationsService.listSupportedPlatforms());
});

export const getGitHubOAuthUrl = asyncHandler(async (req: Request, res: Response) => {
  const redirectUri = typeof req.query.redirectUri === 'string' ? req.query.redirectUri : undefined;
  sendSuccess(req, res, integrationsService.getGitHubOAuthAuthorizeUrl(redirectUri));
});

export const connectPlatform = asyncHandler(async (req: Request, res: Response) => {
  const connected = await integrationsService.connectPlatformAccount(req.auth!, req.body);
  sendSuccess(req, res, connected, 201);
});

export const syncPlatform = asyncHandler(async (req: Request, res: Response) => {
  const platform = req.params.platform as SupportedPlatformId;
  const synced = await integrationsService.syncOfficialPlatform(req.auth!, platform, req.body ?? {});
  sendSuccess(req, res, synced, 200);
});

export const importPlatformData = asyncHandler(async (req: Request, res: Response) => {
  const platform = req.params.platform as SupportedPlatformId;
  const imported = await integrationsService.importAuthorizedPlatformData(req.auth!, platform, req.body);
  sendSuccess(req, res, imported, 201);
});

export const analyzeGitHubRepo = asyncHandler(async (req: Request, res: Response) => {
  const result = await integrationsService.analyzeAndOptionallySaveGitHubRepo(req.auth!, req.body);
  sendSuccess(req, res, result, 200);
});

export const verifyEvidence = asyncHandler(async (req: Request, res: Response) => {
  const updated = await integrationsService.verifyEvidenceRecordByOfficer(
    req.auth!,
    String(req.params.id),
    req.body.entityType,
    req.body.verificationStatus,
    req.ip
  );
  sendSuccess(req, res, updated, 200);
});
