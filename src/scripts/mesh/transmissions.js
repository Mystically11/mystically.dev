export function registerTransmissions(mesh) {
  mesh.on("07-02", {
    type: "video",
    src: "video/meshexplorer/AQN-0H3O0kyxskkxhc1fDErVqqOBJMdtVWscOEQh-kiaEicbapW3zJ283mEAahhxzTNtyqHk05Ks4g0wR6fDejGR9ie_tFOd4JdJ5a4 (1).mp4",
    signal: 0.47,
  });

  mesh.on("01-0A", {
    type: "video",
    src: "video/meshexplorer/AQNM38rB8XVUJ7_VIx7uHQH28bfndoqR7552qGQsxw4V1g78asB-Fr7pTb2Z2NOiSVc1kZzLZ-tBf76nppBOHVq8frO096_cyH9pEpA.mp4",
    signal: 0.1,
  });

  mesh.on("00-06", {
    type: "video",
    src: "video/meshexplorer/AQOPmDWlv2j0x_wC8gUqqfe4xl5UalTav5N_so0hkhUXPISWLBkp_SR73GCe0aUJZZ-DlpyCiSZKORUXohPK6KN48zWEIVVNGinwJJI.mp4",
    signal: 0.73,
  });

  mesh.on("02-00", {
    type: "audio",
    src: "audio/music/meshexplorer/Martin Garrix - Animals (Billboard.com Preview).m4a",
    signal: 0.9,
  });

  mesh.on("04-00", {
    type: "audio",
    src: "audio/music/meshexplorer/pandora - Clark Rainbow.mp3",
    signal: 0.3,
  });

  mesh.on("04-06", {
    type: "audio",
    src: "audio/music/meshexplorer/Alex Warren - Ordinary (Official Video) [u2ah9tWTkmk].opus",
    signal: 0.76,
  });

  mesh.on("05-00", {
    type: "audio",
    src: "audio/music/meshexplorer/Ninajirachi & Porter Robinson - WannaCry [Official Visualiser] - Ninajirachi (1).mp3",
    signal: 0.97,
  });

  mesh.on("05-03", {
    type: "video",
    src: "audio/music/meshexplorer/transmit this cat when they least expect it - InfamousInvictis (360p, h264).mp4",
    signal: 0,
    loop: false,
    start: "begin",
  });

  mesh.on("08-04", {
    type: "audio",
    src: "audio/music/meshexplorer/Ulterior Motives (1985 AOP Mix) [muupHD0dUSM].mp3",
    signal: 0.3,
  });

  mesh.on("24-00", {
    type: "audio",
    src: "audio/music/meshexplorer/mao zedong propaganda music Red Sun in the Sky [OjNpRbNdR7E].opus",
    signal: 0.87,
  });

  mesh.fallback((mast) => ({
    type: "text",
    title: mast.id,
    text: "Signal not decodable",
  }));
}
