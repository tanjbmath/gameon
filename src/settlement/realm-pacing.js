// GameOn's 1× playtest settings. Classic settlement keeps its own clock.
export const pace=Object.freeze({
  firstBuild:100, workPayout:8, buildReview:19, buildJitter:9,
  firstCareer:215, careerReview:60, careerJitter:35, careerStay:240,
  firstGate:420, firstGateJitter:100, gateQuiet:330, gateJitter:140,
  firstRaid:660, firstRaidJitter:190, raidQuiet:540, raidJitter:270,
  constructionBase:112, constructionPerLevel:10, buildQuiet:32,
});
export const waitFor=(base,range,rng)=>base+range*rng();
