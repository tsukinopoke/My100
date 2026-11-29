// My100 の設定ファイル（アップデートしても、このファイルは上書きしないでね）
window.MY100_CONFIG = {
  // Google Cloud で作った「OAuth クライアントID」（xxxx.apps.googleusercontent.com）
  googleClientId: '971841019053-meur88nhallnac4ga8neqdbj2op5ntom.apps.googleusercontent.com',
  // 「困ったこと・ご要望」の Google フォームのURL（空なら窓口は出ません）
  feedbackUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSfuvzlFRnlw5beSekLW-oFIsRImnMKW4eodcydZjhShb_HxXA/viewform',
  // フォームに「バージョン・端末」を自動で入れたいときの項目ID（例：'entry.123456789'）。なければ空でOK
  feedbackEnvEntry: 'entry.1115767439',
  // 「みんなのアイデアに協力」用の Google フォーム（…/formResponse で終わるURL）と、項目ID。空なら機能は出ません
  // アプリのURL（シェアにのせる）とおすすめのハッシュタグ
  // iPhoneでのログインを、別ウィンドウではなく画面ごと切りかえる方式にする（Google Cloudの「承認済みのリダイレクトURI」に appUrl を登録してから true に）
  loginRedirect: true,
  appUrl: 'https://tsukinopoke.github.io/My100/',
  hashtags: '#My100 #やりたいこと100',
  ideaFormUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSf67B-unTocN15G5p66unVvHVhuPGGgNcwB_YiVbAfxiwj_MA/formResponse',
  ideaEntry: 'entry.1937117449',      // やりたいことの文章を入れる項目（例：'entry.111111111'）
  ideaCatEntry: 'entry.307875878'    // カテゴリーを入れる項目（なくてもOK）
};
