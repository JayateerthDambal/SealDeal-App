import { useState, useEffect } from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, where } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import { Deal, MarketFeedData, Article } from '@/types';
import { getMarketIntelligenceFeed } from '@/firebase/functions';
import { AlertTriangle, Rss } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import ArticleCard from '@/components/feed/ArticleCard';
import { useToast } from '@/hooks/use-toast';
// import { HttpsCallableOptions } from 'firebase/functions'; // <-- REMOVED

export default function MarketFeedPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [feedData, setFeedData] = useState<MarketFeedData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string>("all");
  const [topics, setTopics] = useState<string[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<Article[]>([]);

  // Fetch analyzed deals for the filter dropdown
  const [dealsSnapshot, dealsLoading] = useCollection(
    user ? query(
      collection(db, 'deals'),
      where('ownerId', '==', user.uid),
      where('status', '==', '5_Analyzed')
    ) : null
  );
  const allDeals = dealsSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Deal)) || [];

  // This effect fetches the feed data, now with caching
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return; // Don't fetch if no user
    }

    const fetchFeed = async (dealId?: string) => {
      setIsLoading(true);
      setError(null);
      
      const CACHE_KEY = `marketFeedCache_${dealId || 'all'}`;
      const CACHE_DURATION = 3600 * 1000; // 1 hour in milliseconds

      // --- 1. CHECK CACHE FIRST ---
      try {
        const cachedItem = sessionStorage.getItem(CACHE_KEY);
        if (cachedItem) {
          const { data, timestamp } = JSON.parse(cachedItem);
          const isFresh = (new Date().getTime() - timestamp) < CACHE_DURATION;
          
          if (isFresh) {
            console.log(`Loading market feed for '${dealId || 'all'}' from cache...`);
            setFeedData(data);
            setTopics(data.topics || []);
            setFilteredArticles(data.articles || []);
            setIsLoading(false);
            return; // Found fresh data, stop here
          } else {
            console.log("Cache is stale, fetching new feed.");
          }
        }
      } catch (e) {
        console.warn("Failed to read from cache", e);
      }
      // --- END CACHE CHECK ---

      // --- 2. FETCH IF NOT IN CACHE OR STALE ---
      console.log(`Fetching fresh market feed for '${dealId || 'all'}'...`);
      try {
        // --- REMOVED CALL OPTIONS ---
        // const callOptions: HttpsCallableOptions = {
        //   timeout: 180000 // 180,000 ms = 3 minutes
        // };

        // --- FIX: Pass an empty object {} instead of undefined ---
        const dataPayload = dealId ? { dealId } : {};
        
        // --- SIMPLIFIED CALL (1 ARGUMENT) ---
        const { data } = await getMarketIntelligenceFeed(dataPayload);
        
        if (data.success) {
          setFeedData(data);
          setTopics(data.topics || []);
          setFilteredArticles(data.articles || []);

          // --- 4. SAVE TO CACHE ---
          try {
            const cacheItem = {
              data: data,
              timestamp: new Date().getTime()
            };
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(cacheItem));
          } catch (e) {
            console.warn("Failed to write to cache", e);
          }
          // --- END SAVE TO CACHE ---

        } else {
          throw new Error(data.error || "Failed to fetch feed.");
        }
      } catch (err: any) {
        console.error("Error fetching market feed:", err);
        let errorMessage = err.message || "An unknown error occurred.";
        // Handle the specific deadline-exceeded error message
        if (err.code === 'functions/deadline-exceeded' || err.message.includes('deadline-exceeded')) {
            errorMessage = "The market feed is taking longer than usual to generate. Please try again in a moment.";
        }
        setError(errorMessage);
        toast({
          variant: "destructive",
          title: "Error Fetching Feed",
          description: errorMessage
        });
      } finally {
        setIsLoading(false);
      }
    };

    // This effect re-runs when the user *or* the selected deal changes
    fetchFeed(selectedDealId === "all" ? undefined : selectedDealId);
  
  }, [user, toast, selectedDealId]); // Added selectedDealId as a dependency

  // Filter logic (runs on client-side, very fast)
  const onTopicFilterChange = (topic: string) => {
    if (topic === 'all') {
      setFilteredArticles(feedData?.articles || []);
    } else {
      setFilteredArticles(
        feedData?.articles?.filter(article => article.topic === topic) || []
      );
    }
  };

  // Loading skeleton
  const renderSkeletons = () => (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full mt-2" />
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">Market Intelligence Feed</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Real-time news and insights relevant to your portfolio.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Deal Filter */}
        <Select onValueChange={setSelectedDealId} defaultValue="all">
          <SelectTrigger className="w-full md:w-[280px]">
            <SelectValue placeholder="Filter by deal..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Deals (General Feed)</SelectItem>
            {dealsLoading ? (
              <div className="p-2 text-sm text-muted-foreground">Loading deals...</div>
            ) : (
              allDeals.map((deal) => (
                <SelectItem key={deal.id} value={deal.id}>
                  {deal.dealName}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        
        {/* Topic Filter */}
        <Select onValueChange={onTopicFilterChange} defaultValue="all" disabled={isLoading || !feedData}>
          <SelectTrigger className="w-full md:w-[280px]">
            <SelectValue placeholder="Filter by topic..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Topics ({feedData?.articles?.length || 0})</SelectItem>
            {topics.map((topic) => (
              <SelectItem key={topic} value={topic}>
                {topic}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {/* Feed Content */}
      <div className="mt-6">
        {isLoading && renderSkeletons()}
        
        {!isLoading && error && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader className="flex flex-row items-center gap-3 space-y-0">
              <AlertTriangle className="h-6 w-6 text-destructive" />
              <div>
                <CardTitle className="text-destructive">Error Loading Feed</CardTitle>
                <CardDescription className="text-destructive/80">
                  {error}
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        )}
        
        {!isLoading && !error && filteredArticles.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Rss className="h-12 w-12 mx-auto mb-4" />
            <h3 className="text-xl font-semibold">No Articles Found</h3>
            <p>No recent news articles match your filter criteria.</p>
          </div>
        )}

        {!isLoading && !error && filteredArticles.length > 0 && (
          <div className="space-y-4">
            {filteredArticles.map((article, index) => (
              <ArticleCard key={index} article={article} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

