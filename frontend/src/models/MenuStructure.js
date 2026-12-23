/** MenuStructure folded into MenuItem — kept for import compatibility */
export default {
  find() { return { lean() { return { exec: async () => [] }; }, sort() { return this; }, then: (r) => r([]); }; },
  findOne() { return { lean() { return { exec: async () => null }; }, then: (r) => r(null) }; },
};
