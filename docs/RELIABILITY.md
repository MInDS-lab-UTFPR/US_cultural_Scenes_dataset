# Sampling error against venue count

For H3 resolution-7 cells with enough venues, we repeatedly drew N venues at random (15,000 draws per N) and measured the Euclidean (L2) distance, over the 15 scene dimensions, between the subsample mean and the full-cell mean. The table gives the median.

| Venues sampled | 10 | 20 | 50 | 100 | 200 |
|---|---:|---:|---:|---:|---:|
| Median L2 error | 0.41 | 0.29 | 0.17 | 0.11 | 0.05 |

An L2 error of 0.17 spread evenly over 15 dimensions is about 0.04 per dimension (0.17 / sqrt(15)), against a pooled score standard deviation of 0.21. Cosine similarity between the two means exceeds 0.999 even at N = 10, because venue vectors share a dominant baseline direction; L2 distance is the more informative diagnostic.

Source: `results/files/09_spatial_stability_bootstrap_real.csv`, produced by `src/09_validate_spatial_stability.py`.
