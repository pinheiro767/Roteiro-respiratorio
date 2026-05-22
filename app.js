const roteiro = [
  {secao:"Nariz externo", titulo:"Nariz externo", itens:["Ápice","Raiz","Dorso","Narinas","Asas do nariz","Osso nasal, maxila"]},
  {secao:"Cavidade nasal", titulo:"Cavidade Nasal", itens:["Teto: lâmina cribriforme do etmóide","Assoalho: palato duro","Septo nasal: cartilagem do septo nasal, lâmina perpendicular do etmóide e osso vômer","Conchas nasais superior, média e inferior","Meato nasal superior, médio e inferior"]},
  {secao:"Seios paranasais", titulo:"Seios paranasais", itens:["Seio maxilar","Seio frontal","Seio esfenoidal","Células etmoidais"]},
  {secao:"Faringe", titulo:"Faringe", itens:["Parte nasal da faringe — nasofaringe","Óstio faríngeo da tuba auditiva","Tonsila faríngea","Parte oral da faringe — orofaringe","Tonsilas palatinas dentro da fossa tonsilar","Tonsilas linguais","Parte laríngea da faringe — laringofaringe"]},
  {secao:"Laringe", titulo:"Laringe", itens:["Da epiglote até base da cartilagem cricóide; comunica-se com a traquéia","Cartilagem epiglótica","Cartilagem tireóidea","Prega vestibular","Prega vocal"]},
  {secao:"Traqueia", titulo:"Traqueia", itens:["15 a 20 cartilagens traqueais","Ligamentos anulares","Músculo traqueal","Carina da traqueia"]},
  {secao:"Brônquios", titulo:"Brônquios", itens:["Brônquio principal direito e esquerdo","Brônquios lobares","Brônquios segmentares"]},
  {secao:"Pulmões", titulo:"Pulmões", itens:["Ápice","Base","Faces pulmonares: costal, diafragmática, mediastínica","Bordas pulmonares: anterior, posterior e inferior","Fissuras pulmonares: oblíqua e horizontal","Raiz pulmonar: vasos linfáticos, nervos, vasos brônquicos, veias pulmonares, artéria pulmonar e brônquio","Hilo pulmonar: região onde penetra a raiz"]}
];

let state = JSON.parse(localStorage.getItem("respiratorioPWA") || "{}");
let currentIndex = null;
let deferredPrompt = null;

const app = document.getElementById("app");
const template = document.getElementById("cardTemplate");
const cameraInput = document.getElementById("cameraInput");
const fileInput = document.getElementById("fileInput");

function save(){ localStorage.setItem("respiratorioPWA", JSON.stringify(state)); updateStats(); }
function key(i){ return `item_${i}`; }
function ensure(i){ if(!state[key(i)]) state[key(i)] = {notes:"", files:[]}; return state[key(i)]; }

function render(){
  app.innerHTML = "";
  roteiro.forEach((r, i) => {
    const data = ensure(i);
    const node = template.content.cloneNode(true);
    const card = node.querySelector(".card");
    node.querySelector(".section-label").textContent = r.secao;
    node.querySelector("h3").textContent = r.titulo;
    const ul = node.querySelector(".items");
    r.itens.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });
    const notes = node.querySelector(".notes");
    notes.value = data.notes || "";
    notes.addEventListener("input", () => { data.notes = notes.value; save(); });

    node.querySelector(".photo-btn").onclick = () => { currentIndex = i; cameraInput.click(); };
    node.querySelector(".attach-btn").onclick = () => { currentIndex = i; fileInput.click(); };

    const gallery = node.querySelector(".gallery");
    const count = node.querySelector(".count");
    count.textContent = `${data.files.length} ${data.files.length === 1 ? "imagem" : "imagens"}`;
    data.files.forEach((file, idx) => {
      const div = document.createElement("div");
      div.className = "thumb";
      if(file.type && file.type.includes("pdf")){
        div.innerHTML = `<div class="pdf">PDF<br>${file.name || "arquivo"}</div>`;
      } else {
        const img = document.createElement("img");
        img.src = file.data;
        img.alt = file.name || r.titulo;
        div.appendChild(img);
      }
      const rm = document.createElement("button");
      rm.className = "remove";
      rm.type = "button";
      rm.textContent = "×";
      rm.onclick = () => { data.files.splice(idx,1); save(); render(); };
      div.appendChild(rm);
      gallery.appendChild(div);
    });
    app.appendChild(node);
  });
  updateStats();
}

function updateStats(){
  const totalFiles = Object.values(state).reduce((sum, v) => sum + (v.files?.length || 0), 0);
  const filled = Object.values(state).filter(v => (v.files?.length || 0) > 0 || (v.notes || "").trim()).length;
  document.getElementById("stats").innerHTML = `
    <div class="stat"><strong>${roteiro.length}</strong><span>blocos anatômicos</span></div>
    <div class="stat"><strong>${totalFiles}</strong><span>arquivos/imagens salvos</span></div>
    <div class="stat"><strong>${filled}</strong><span>blocos com registro</span></div>`;
}

function readFiles(files){
  if(currentIndex === null) return;
  const data = ensure(currentIndex);
  [...files].forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      data.files.push({name:file.name, type:file.type, data:e.target.result, date:new Date().toLocaleString("pt-BR")});
      save(); render();
    };
    reader.readAsDataURL(file);
  });
}

cameraInput.addEventListener("change", e => { readFiles(e.target.files); cameraInput.value = ""; });
fileInput.addEventListener("change", e => { readFiles(e.target.files); fileInput.value = ""; });

document.getElementById("themeBtn").onclick = () => {
  document.body.classList.toggle("light");
  localStorage.setItem("themeRespiratorio", document.body.classList.contains("light") ? "light" : "dark");
};
if(localStorage.getItem("themeRespiratorio") === "light") document.body.classList.add("light");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
});
document.getElementById("installBtn").onclick = async () => {
  if(deferredPrompt){ deferredPrompt.prompt(); deferredPrompt = null; }
  else alert("No celular, toque no menu do navegador e escolha “Adicionar à tela inicial”.");
};

document.getElementById("clearAllBtn").onclick = () => {
  if(confirm("Deseja apagar todas as fotos, arquivos e anotações salvas neste aparelho?")){
    state = {}; save(); render();
  }
};

async function generatePDF(){
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({orientation:"portrait", unit:"mm", format:"a4"});
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  let y = 14;

  function addHeader(){
    pdf.setFont("helvetica","bold"); pdf.setFontSize(13);
    pdf.text("Universidade Estadual de Maringá", 12, y); y += 7;
    pdf.setFont("helvetica","normal"); pdf.setFontSize(11);
    pdf.text("Disciplina Anatomia Humana", 12, y); y += 6;
    pdf.text("Professora: Cláudia Regina Pinheiro Lopes", 12, y); y += 8;
    pdf.setFont("helvetica","bold"); pdf.setFontSize(16);
    pdf.text("ROTEIRO DO SISTEMA RESPIRATÓRIO", 12, y); y += 10;
  }
  function check(space=20){ if(y + space > H - 14){ pdf.addPage(); y = 14; } }
  addHeader();

  for(let i=0; i<roteiro.length; i++){
    const r = roteiro[i], data = ensure(i);
    check(38);
    pdf.setFont("helvetica","bold"); pdf.setFontSize(14);
    pdf.text(r.titulo, 12, y); y += 7;
    pdf.setFont("helvetica","normal"); pdf.setFontSize(10);
    r.itens.forEach(item => {
      check(7);
      const lines = pdf.splitTextToSize("• " + item, W - 24);
      pdf.text(lines, 14, y); y += lines.length * 5;
    });
    if((data.notes || "").trim()){
      check(14);
      pdf.setFont("helvetica","bold"); pdf.text("Anotações:", 12, y); y += 5;
      pdf.setFont("helvetica","normal");
      const lines = pdf.splitTextToSize(data.notes, W - 24);
      pdf.text(lines, 12, y); y += lines.length * 5 + 3;
    }
    for(const file of data.files || []){
      if(file.type && file.type.includes("pdf")){
        check(10); pdf.text(`Arquivo anexado: ${file.name}`, 12, y); y += 7; continue;
      }
      try{
        check(85);
        const img = new Image();
        img.src = file.data;
        await new Promise(res => { img.onload = res; img.onerror = res; });
        const maxW = W - 24, maxH = 82;
        let iw = maxW, ih = img.height ? (img.height * iw / img.width) : 60;
        if(ih > maxH){ ih = maxH; iw = img.width ? (img.width * ih / img.height) : maxW; }
        pdf.addImage(file.data, "JPEG", 12, y, iw, ih, undefined, "FAST");
        y += ih + 6;
      }catch(e){
        check(10); pdf.text(`Imagem não inserida: ${file.name || "arquivo"}`, 12, y); y += 7;
      }
    }
    y += 4;
  }
  pdf.save("roteiro-sistema-respiratorio-uem.pdf");
}

document.getElementById("generatePdfBtnTop").onclick = generatePDF;
document.getElementById("generatePdfBtnBottom").onclick = generatePDF;

if("serviceWorker" in navigator){ navigator.serviceWorker.register("sw.js"); }
render();
