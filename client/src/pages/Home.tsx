import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Download, Music, Video, Loader2, CheckCircle2, XCircle, Play } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [selectedFormat, setSelectedFormat] = useState<"mp3" | "mp4">("mp3");
  const [bitrate, setBitrate] = useState("192");
  const [resolution, setResolution] = useState("720");
  const [isValidating, setIsValidating] = useState(false);
  const [videoInfo, setVideoInfo] = useState<any>(null);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [isConverting, setIsConverting] = useState(false);

  const validateUrlMutation = trpc.converter.validateUrl.useQuery(
    { url: youtubeUrl },
    { enabled: false }
  );

  const convertToMp3Mutation = trpc.converter.convertToMp3.useMutation({
    onSuccess: (data) => {
      setIsConverting(false);
      setConversionProgress(100);
      toast.success("Conversion completed!");
      setYoutubeUrl("");
      setVideoInfo(null);
      historyQuery.refetch();
      // Trigger download
      const a = document.createElement("a");
      a.href = data.downloadUrl;
      a.download = `${videoInfo?.title || "audio"}.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    onError: (error) => {
      setIsConverting(false);
      setConversionProgress(0);
      toast.error(error.message || "Conversion failed");
    },
  });

  const convertToMp4Mutation = trpc.converter.convertToMp4.useMutation({
    onSuccess: (data) => {
      setIsConverting(false);
      setConversionProgress(100);
      toast.success("Conversion completed!");
      setYoutubeUrl("");
      setVideoInfo(null);
      historyQuery.refetch();
      // Trigger download
      const a = document.createElement("a");
      a.href = data.downloadUrl;
      a.download = `${videoInfo?.title || "video"}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    onError: (error) => {
      setIsConverting(false);
      setConversionProgress(0);
      toast.error(error.message || "Conversion failed");
    },
  });

  const historyQuery = trpc.converter.getHistory.useQuery(
    { limit: 10 },
    { enabled: isAuthenticated }
  );

  const handleValidateUrl = async () => {
    if (!youtubeUrl.trim()) {
      toast.error("Please enter a YouTube URL");
      return;
    }

    setIsValidating(true);
    try {
      const result = await validateUrlMutation.refetch();
      if (result.data) {
        setVideoInfo(result.data);
        toast.success("Video found: " + result.data.title);
      }
    } catch (error) {
      setVideoInfo(null);
      toast.error("Invalid YouTube URL");
    } finally {
      setIsValidating(false);
    }
  };

  const handleConvert = async () => {
    if (!youtubeUrl || !videoInfo) {
      toast.error("Please validate the YouTube URL first");
      return;
    }

    setIsConverting(true);
    setConversionProgress(10);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setConversionProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + Math.random() * 30;
      });
    }, 1000);

    try {
      if (selectedFormat === "mp3") {
        await convertToMp3Mutation.mutateAsync({
          url: youtubeUrl,
          bitrate: bitrate as "128" | "192" | "320",
        });
      } else {
        await convertToMp4Mutation.mutateAsync({
          url: youtubeUrl,
          resolution: resolution as "360" | "720" | "1080",
        });
      }
    } finally {
      clearInterval(progressInterval);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-border/50 shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold">YouTube Converter</CardTitle>
            <CardDescription>Convert videos to MP3 and MP4 instantly</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              Sign in to start converting your favorite YouTube videos to audio and video formats.
            </p>
            <Button asChild className="w-full" size="lg">
              <a href={getLoginUrl()}>Sign In to Continue</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <div className="container max-w-6xl mx-auto py-12 px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            Genix YouTube Converter
          </h1>
          <p className="text-lg text-muted-foreground">
            Convert YouTube videos to MP3 audio or MP4 video with customizable quality settings
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Converter */}
          <div className="lg:col-span-2">
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle>Convert Video</CardTitle>
                <CardDescription>Paste a YouTube URL and choose your format</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* URL Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">YouTube URL</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      disabled={isConverting}
                      className="flex-1"
                    />
                    <Button
                      onClick={handleValidateUrl}
                      disabled={isValidating || isConverting || !youtubeUrl}
                      variant="outline"
                    >
                      {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Check"}
                    </Button>
                  </div>
                </div>

                {/* Video Info */}
                {videoInfo && (
                  <Card className="bg-accent/5 border-accent/20">
                    <CardContent className="pt-4">
                      <div className="flex gap-4">
                        {videoInfo.thumbnail && (
                          <img
                            src={videoInfo.thumbnail}
                            alt="Video thumbnail"
                            className="w-24 h-24 rounded-lg object-cover"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold text-sm line-clamp-2">{videoInfo.title}</h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            Duration: {Math.floor(videoInfo.duration / 60)}:{String(videoInfo.duration % 60).padStart(2, "0")}
                          </p>
                          <Badge className="mt-2" variant="secondary">
                            Ready to convert
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Format Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">Output Format</label>
                  <Tabs value={selectedFormat} onValueChange={(v) => setSelectedFormat(v as "mp3" | "mp4")}>
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="mp3" className="flex items-center gap-2">
                        <Music className="w-4 h-4" />
                        MP3 Audio
                      </TabsTrigger>
                      <TabsTrigger value="mp4" className="flex items-center gap-2">
                        <Video className="w-4 h-4" />
                        MP4 Video
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="mp3" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Audio Bitrate</label>
                        <Select value={bitrate} onValueChange={setBitrate} disabled={isConverting}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="128">128 kbps (Low Quality)</SelectItem>
                            <SelectItem value="192">192 kbps (Standard)</SelectItem>
                            <SelectItem value="320">320 kbps (High Quality)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </TabsContent>

                    <TabsContent value="mp4" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Video Resolution</label>
                        <Select value={resolution} onValueChange={setResolution} disabled={isConverting}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="360">360p (Low Quality)</SelectItem>
                            <SelectItem value="720">720p (Standard HD)</SelectItem>
                            <SelectItem value="1080">1080p (Full HD)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>

                {/* Conversion Progress */}
                {isConverting && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium">Converting...</label>
                      <span className="text-xs text-muted-foreground">{Math.round(conversionProgress)}%</span>
                    </div>
                    <Progress value={conversionProgress} className="h-2" />
                  </div>
                )}

                {/* Convert Button */}
                <Button
                  onClick={handleConvert}
                  disabled={!videoInfo || isConverting}
                  size="lg"
                  className="w-full"
                >
                  {isConverting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Converting...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Convert & Download
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Settings & History */}
          <div className="space-y-6">
            {/* Settings Card */}
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Quick Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="font-medium mb-2">Default Format</p>
                  <p className="text-muted-foreground">
                    {selectedFormat === "mp3" ? "Audio (MP3)" : "Video (MP4)"}
                  </p>
                </div>
                <div>
                  <p className="font-medium mb-2">
                    {selectedFormat === "mp3" ? "Bitrate" : "Resolution"}
                  </p>
                  <p className="text-muted-foreground">
                    {selectedFormat === "mp3" ? `${bitrate} kbps` : `${resolution}p`}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Recent Conversions */}
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Recent Conversions</CardTitle>
                <CardDescription className="text-xs">Last 10 conversions</CardDescription>
              </CardHeader>
              <CardContent>
                {historyQuery.isLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  </div>
                ) : historyQuery.data && historyQuery.data.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {historyQuery.data.map((conversion: any) => (
                      <div
                        key={conversion.id}
                        className="p-3 rounded-lg bg-accent/5 border border-accent/20 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{conversion.videoTitle}</p>
                            <p className="text-muted-foreground text-xs mt-1">
                              {conversion.format.toUpperCase()}
                              {conversion.bitrate && ` • ${conversion.bitrate}kbps`}
                              {conversion.resolution && ` • ${conversion.resolution}p`}
                            </p>
                          </div>
                          {conversion.status === "completed" && (
                            <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                          )}
                          {conversion.status === "failed" && (
                            <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                          )}
                          {conversion.status === "processing" && (
                            <Loader2 className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0 mt-0.5" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">No conversions yet</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-border/50">
            <CardHeader>
              <Music className="w-6 h-6 text-accent mb-2" />
              <CardTitle className="text-lg">MP3 Audio</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Extract audio from YouTube videos with adjustable bitrate quality from 128 to 320 kbps.
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader>
              <Video className="w-6 h-6 text-accent mb-2" />
              <CardTitle className="text-lg">MP4 Video</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Download videos in multiple resolutions from 360p to 1080p Full HD quality.
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader>
              <Play className="w-6 h-6 text-accent mb-2" />
              <CardTitle className="text-lg">Fast Conversion</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Quick and efficient conversion with real-time progress tracking and instant downloads.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
