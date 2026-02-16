import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  isValidYouTubeUrl,
  getVideoInfo,
  convertToMp3,
  convertToMp4,
} from "./youtube";
import {
  createConversion,
  getUserConversions,
  getConversionById,
  updateConversionStatus,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  converter: router({
    validateUrl: publicProcedure
      .input(z.object({ url: z.string().url() }))
      .query(async ({ input }) => {
        if (!isValidYouTubeUrl(input.url)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Invalid YouTube URL",
          });
        }

        try {
          const videoInfo = await getVideoInfo(input.url);
          return {
            valid: true,
            ...videoInfo,
          };
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to fetch video info",
          });
        }
      }),

    convertToMp3: protectedProcedure
      .input(
        z.object({
          url: z.string().url(),
          bitrate: z.enum(["128", "192", "320"]).default("192"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (!isValidYouTubeUrl(input.url)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Invalid YouTube URL",
          });
        }

        try {
          const videoInfo = await getVideoInfo(input.url);

          const conversion = await createConversion({
            userId: ctx.user.id,
            youtubeUrl: input.url,
            videoTitle: videoInfo.title,
            format: "mp3",
            bitrate: input.bitrate,
            status: "processing",
            duration: videoInfo.duration,
          });

          const conversionId = (conversion as any).insertId;

          try {
            const { downloadUrl, fileSize } = await convertToMp3(
              input.url,
              input.bitrate as "128" | "192" | "320",
              conversionId
            );

            await updateConversionStatus(conversionId, "completed", {
              downloadUrl,
              fileSize,
            });

            return {
              id: conversionId,
              status: "completed",
              downloadUrl,
              fileSize,
            };
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : "Unknown error";
            await updateConversionStatus(conversionId, "failed", {
              errorMessage,
            });

            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: errorMessage,
            });
          }
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message:
              error instanceof Error ? error.message : "Conversion failed",
          });
        }
      }),

    convertToMp4: protectedProcedure
      .input(
        z.object({
          url: z.string().url(),
          resolution: z.enum(["360", "720", "1080"]).default("720"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (!isValidYouTubeUrl(input.url)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Invalid YouTube URL",
          });
        }

        try {
          const videoInfo = await getVideoInfo(input.url);

          const conversion = await createConversion({
            userId: ctx.user.id,
            youtubeUrl: input.url,
            videoTitle: videoInfo.title,
            format: "mp4",
            resolution: input.resolution,
            status: "processing",
            duration: videoInfo.duration,
          });

          const conversionId = (conversion as any).insertId;

          try {
            const { downloadUrl, fileSize } = await convertToMp4(
              input.url,
              input.resolution as "360" | "720" | "1080",
              conversionId
            );

            await updateConversionStatus(conversionId, "completed", {
              downloadUrl,
              fileSize,
            });

            return {
              id: conversionId,
              status: "completed",
              downloadUrl,
              fileSize,
            };
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : "Unknown error";
            await updateConversionStatus(conversionId, "failed", {
              errorMessage,
            });

            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: errorMessage,
            });
          }
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message:
              error instanceof Error ? error.message : "Conversion failed",
          });
        }
      }),

    getHistory: protectedProcedure
      .input(
        z.object({
          limit: z.number().int().positive().default(20),
        })
      )
      .query(async ({ input, ctx }) => {
        return getUserConversions(ctx.user.id, input.limit);
      }),

    getConversion: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const conversion = await getConversionById(input.id);

        if (!conversion) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Conversion not found",
          });
        }

        if (conversion.userId !== ctx.user.id) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You do not have access to this conversion",
          });
        }

        return conversion;
      }),
  }),
});

export type AppRouter = typeof appRouter;
