# Made by Claude Haiku 5.5
# https://github.com/inu-zip/atcoder-julia-lib/blob/main/atjlbase.jl
const INPUT = split(read(stdin, String))
const POS = Ref(1)

const OUT = IOBuffer()

#=
# 競技プログラミング補助ライブラリ 説明書

## 概要
AtCoder向けのJuliaベースコードです。入力読み取り、高速出力、1次元DPの補助関数を含みます。

## 入力関数
| 関数 | 役割 |
|---|---|
| `readstr()` | 次のトークンを文字列で返す |
| `readint()` | 次のトークンを`Int`で返す |
| `readvec(n)` | `n`個の整数をベクトルで返す |
| `readgrid(h)` | `h`行の文字列を配列で返す |
| `readintgrid(h, w)` | `h`×`w`の整数行列を返す |

## 出力関数
| 関数 | 役割 |
|---|---|
| `output(x...)` | 内部バッファに溜める。引数は空白区切りで出力される |

最後に`write(stdout, take!(OUT))`と`flush(stdout)`で一括出力します。

## 1次元DP補助
### `const INF = typemax(Int) ÷ 2`
遷移で`INF + 重み`のような加算をしてもオーバーフローしない無限大です。

### `makedp1(v, n)`
長さ`n`の配列を値`v`で初期化します。インデックスは呼び出し側で統一してください。
例: `dp = makedp1(INF, n + 1)`（0始まりの`dp[0]`から使う場合）

### `chmin!(a, i, v)`
`a[i]`を`min(a[i], v)`に更新します。更新されたら`true`を返します。

### `chmax!(a, i, v)`
`a[i]`を`max(a[i], v)`に更新します。更新されたら`true`を返します。

## 使用例
```julia
dp = makedp1(INF, n + 1)
dp[0] = 0
for i in 0:n-1
    chmin!(dp, i + 1, dp[i] + cost[i])
end
output(dp[n])
```

## 注意
- `INF`を持つ値に対して、さらに加算する場合は`INF`との比較で到達不能を判定してください。
- 経路復元が必要な場合は、更新時に遷移元を別配列へ記録するよう拡張してください。
=#

function readstr()::String
    s = INPUT[POS[]]
    POS[] += 1
    return s
end

function readint()::Int
    return parse(Int, readstr())
end

function readvec(n::Integer)::Vector{Int}
    return [readint() for _ in 1:n]
end

function readgrid(h::Integer)::Vector{String}
    return [readstr() for _ in 1:h]
end

function readintgrid(h::Integer, w::Integer)::Matrix{Int}
    g = Matrix{Int}(undef, h, w)
    for i in 1:h, j in 1:w
        g[i, j] = readint()
    end
    return g
end

# 高速出力: 内部のバッファに溜めて、最後にまとめて書き出す
function output(x...)
    println(OUT, x...)
end

# DP補助
const INF = typemax(Int) ÷ 2

# 長さnの1次元配列を値vで初期化する
function makedp1(v, n::Integer)
    return fill(v, n)
end

# a[i] を min(a[i], v) に更新する。更新されたら true
function chmin!(a::AbstractVector, i::Integer, v)::Bool
    if v < a[i]
        a[i] = v
        return true
    end
    return false
end

# a[i] を max(a[i], v) に更新する。更新されたら true
function chmax!(a::AbstractVector, i::Integer, v)::Bool
    if v > a[i]
        a[i] = v
        return true
    end
    return false
end

function solve()
    x = 0

    output(x)
end

solve()
write(stdout, take!(OUT))
flush(stdout)
