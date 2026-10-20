import { describe, expect, it } from "@jest/globals";
import { findStalePostIds } from "@/lib/posts/stale-posts";

describe("findStalePostIds", () => {
  it("returns an empty array when fetchComplete is false", () => {
    const localPosts = [
      { id: "post-1", googlePostId: "accounts/1/locations/1/localPosts/1" },
      { id: "post-2", googlePostId: "accounts/1/locations/1/localPosts/2" },
    ];
    const googlePostNames = ["accounts/1/locations/1/localPosts/1"];

    const result = findStalePostIds({
      localPosts,
      googlePostNames,
      fetchComplete: false,
    });

    expect(result).toEqual([]);
  });

  it("returns an empty array when Google returned zero posts while more than 3 local posts exist", () => {
    const localPosts = [
      { id: "post-1", googlePostId: "accounts/1/locations/1/localPosts/1" },
      { id: "post-2", googlePostId: "accounts/1/locations/1/localPosts/2" },
      { id: "post-3", googlePostId: "accounts/1/locations/1/localPosts/3" },
      { id: "post-4", googlePostId: "accounts/1/locations/1/localPosts/4" },
    ];

    const result = findStalePostIds({
      localPosts,
      googlePostNames: [],
      fetchComplete: true,
    });

    expect(result).toEqual([]);
  });

  it("returns stale IDs when Google returned zero posts and 3 or fewer local posts exist", () => {
    const localPosts = [
      { id: "post-1", googlePostId: "accounts/1/locations/1/localPosts/1" },
      { id: "post-2", googlePostId: "accounts/1/locations/1/localPosts/2" },
      { id: "post-3", googlePostId: "accounts/1/locations/1/localPosts/3" },
    ];

    const result = findStalePostIds({
      localPosts,
      googlePostNames: [],
      fetchComplete: true,
    });

    expect(result).toEqual(["post-1", "post-2", "post-3"]);
  });

  it("returns IDs of local posts with non-null googlePostId not in googlePostNames", () => {
    const localPosts = [
      { id: "post-1", googlePostId: "accounts/1/locations/1/localPosts/1" },
      { id: "post-2", googlePostId: "accounts/1/locations/1/localPosts/2" },
      { id: "post-3", googlePostId: "accounts/1/locations/1/localPosts/3" },
    ];
    const googlePostNames = [
      "accounts/1/locations/1/localPosts/1",
      "accounts/1/locations/1/localPosts/3",
    ];

    const result = findStalePostIds({
      localPosts,
      googlePostNames,
      fetchComplete: true,
    });

    expect(result).toEqual(["post-2"]);
  });

  it("ignores local posts with null googlePostId", () => {
    const localPosts = [
      { id: "post-draft-1", googlePostId: null },
      { id: "post-live-1", googlePostId: "accounts/1/locations/1/localPosts/1" },
      { id: "post-live-2", googlePostId: "accounts/1/locations/1/localPosts/2" },
    ];
    const googlePostNames = ["accounts/1/locations/1/localPosts/1"];

    const result = findStalePostIds({
      localPosts,
      googlePostNames,
      fetchComplete: true,
    });

    expect(result).toEqual(["post-live-2"]);
  });

  it("returns an empty array when all local posts are present in googlePostNames", () => {
    const localPosts = [
      { id: "post-1", googlePostId: "accounts/1/locations/1/localPosts/1" },
      { id: "post-2", googlePostId: "accounts/1/locations/1/localPosts/2" },
    ];
    const googlePostNames = [
      "accounts/1/locations/1/localPosts/1",
      "accounts/1/locations/1/localPosts/2",
      "accounts/1/locations/1/localPosts/3",
    ];

    const result = findStalePostIds({
      localPosts,
      googlePostNames,
      fetchComplete: true,
    });

    expect(result).toEqual([]);
  });

  it("returns an empty array when localPosts is empty", () => {
    const result = findStalePostIds({
      localPosts: [],
      googlePostNames: ["accounts/1/locations/1/localPosts/1"],
      fetchComplete: true,
    });

    expect(result).toEqual([]);
  });
});
