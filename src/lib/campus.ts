/** Room inventory supplied by the owner. Classes and allocations remain demo fixtures. */
export const campusFloors = [
  {
    floor: 1,
    program: "Teknik Elektro",
    rooms: ["103", "106", "110", "107", "109"],
    demoPrefix: "C",
  },
  {
    floor: 2,
    program: "Teknik Elektronika",
    rooms: ["202", "205", "209", "206", "207", "208"],
    demoPrefix: "B",
  },
  {
    floor: 3,
    program: "Teknik Telekomunikasi",
    rooms: ["301", "302", "303", "304", "306", "307", "308", "309"],
    demoPrefix: "A",
  },
] as const;
